import { Prisma } from "@prisma/client";
import { db } from "./db";
import { PLATFORM_TENANT_SLUG, tenantPath } from "./tenant-paths";
import { intakeRejection } from "./lead-intake";
import { parseLeadText } from "./lead-parser";
import { sendAssigneeLeadMail, sendLeadNotificationMail, sendMasterLeadMail } from "./lead-notify-mail";
import { autoTagNewLead } from "./chains";
import { sendPushToUser } from "./push";
import { newsletterEnabled } from "./newsletter-feature";

export type InboundMail = {
  messageId: string;
  from?: string | null;
  /** Alle Empfänger-Adressen (To, Cc, Delivered-To …). */
  to?: string | null;
  subject?: string | null;
  receivedAt?: Date;
  text: string;
  html?: string | null;
};

export type ProcessResult =
  | { status: "DUPLICATE" }
  | { status: "IGNORED" | "FAILED"; error: string; inboundId: string }
  | { status: "PROCESSED"; leadId: string; assignedToId: string | null; inboundId: string };

/** Alle Leads gehören zum einzigen Dashboard (Function Concept). */
async function platformTenantId(): Promise<string> {
  const platform = await db.tenant.findUniqueOrThrow({ where: { slug: PLATFORM_TENANT_SLUG }, select: { id: true } });
  return platform.id;
}

/**
 * Verarbeitet eine eingehende Mail: speichert sie, parst den Lead, legt ihn an,
 * verteilt ihn per Round-Robin und benachrichtigt den Vertriebler.
 */
export async function processInboundMail(mail: InboundMail, options: { skipSubjectFilter?: boolean } = {}): Promise<ProcessResult> {
  const existing = await db.inboundEmail.findUnique({ where: { messageId: mail.messageId } });
  if (existing) return { status: "DUPLICATE" };

  const rawText = mail.text || mail.html || "";
  const parsed = parseLeadText(mail.text, mail.html);
  const tenantId = await platformTenantId();
  const inboundData = {
    tenantId,
    messageId: mail.messageId,
    from: mail.from,
    to: mail.to,
    subject: mail.subject,
    receivedAt: mail.receivedAt,
    rawText,
  };

  const rejection = parsed.ok && !options.skipSubjectFilter ? await intakeRejection(mail) : null;
  if (rejection) {
    const error = rejection;
    const inbound = await db.inboundEmail.create({ data: { ...inboundData, status: "IGNORED", error } });
    return { status: "IGNORED", error, inboundId: inbound.id };
  }

  if (!parsed.ok) {
    // Jede Mail wird geprüft; Mails ohne Lead-JSON werden nur protokolliert.
    const inbound = await db.inboundEmail.create({ data: { ...inboundData, status: "IGNORED", error: parsed.error } });
    return { status: "IGNORED", error: parsed.error, inboundId: inbound.id };
  }

  let created: { lead: { id: string; fullName: string | null; phone: string | null }; assignedToId: string | null; inboundId: string };
  try {
    created = await db.$transaction(async (tx) => {
      const inbound = await tx.inboundEmail.create({ data: { ...inboundData, status: "PROCESSED" } });
      const leadResult = await createLead(tx, tenantId, parsed.lead, inbound.id, mail.receivedAt);
      return { ...leadResult, inboundId: inbound.id };
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { status: "DUPLICATE" };
    }
    const error = (err as Error).message;
    let inbound;
    try {
      inbound = await db.inboundEmail.create({ data: { ...inboundData, status: "FAILED", error } });
    } catch (recordError) {
      if (recordError instanceof Prisma.PrismaClientKnownRequestError && recordError.code === "P2002") {
        return { status: "DUPLICATE" };
      }
      throw recordError;
    }
    return { status: "FAILED", error, inboundId: inbound.id };
  }
  const { lead, assignedToId, inboundId } = created;
  await notifyNewLead(tenantId, lead.id, lead.fullName, lead.phone, assignedToId).catch((err) => console.error("[notify]", err));
  return { status: "PROCESSED", leadId: lead.id, assignedToId, inboundId };
}

/** Verarbeitet eine gespeicherte IGNORED/FAILED-Mail erneut (Admin-Button). */
export async function reprocessInbound(inboundId: string): Promise<ProcessResult> {
  const inbound = await db.inboundEmail.findUniqueOrThrow({ where: { id: inboundId }, include: { lead: true } });
  if (inbound.lead) return { status: "PROCESSED", leadId: inbound.lead.id, assignedToId: inbound.lead.assignedToId, inboundId };

  const parsed = parseLeadText(inbound.rawText, inbound.rawText);
  if (!parsed.ok) {
    await db.inboundEmail.update({ where: { id: inboundId }, data: { error: parsed.error } });
    return { status: inbound.status === "FAILED" ? "FAILED" : "IGNORED", error: parsed.error, inboundId };
  }
  const tenantId = inbound.tenantId ?? (await platformTenantId());
  const { lead, assignedToId } = await db.$transaction(async (tx) => {
    await tx.inboundEmail.update({ where: { id: inboundId }, data: { status: "PROCESSED", error: null, tenantId } });
    return createLead(tx, tenantId, parsed.lead, inboundId, inbound.receivedAt);
  });
  await notifyNewLead(tenantId, lead.id, lead.fullName, lead.phone, assignedToId);
  return { status: "PROCESSED", leadId: lead.id, assignedToId, inboundId };
}

async function createLead(
  tx: Prisma.TransactionClient,
  tenantId: string,
  parsed: Extract<ReturnType<typeof parseLeadText>, { ok: true }>["lead"],
  sourceEmailId: string | null,
  receivedAt?: Date,
) {
  // Leads werden nicht mehr automatisch verteilt.
  const assignedToId: string | null = null;
  const defaultStage = await tx.pipelineStage.findFirst({ where: { tenantId, isDefault: true }, select: { id: true } });
  const lead = await tx.lead.create({
    data: {
      tenantId,
      stageId: defaultStage?.id ?? null,
      receivedAt: receivedAt ?? new Date(),
      fullName: parsed.fullName,
      email: parsed.email,
      phone: parsed.phone,
      language: parsed.language,
      rawJson: parsed.raw as Prisma.InputJsonValue,
      assignedToId,
      sourceEmailId,
      answers: { create: parsed.answers },
      activities: {
        create: [
          { type: "CREATED" },
          ...(assignedToId ? [{ type: "ASSIGNED" as const, meta: { toUserId: assignedToId, auto: true } }] : []),
        ],
      },
    },
  });
  return { lead, assignedToId };
}

async function notifyNewLead(tenantId: string, leadId: string, name: string | null, phone: string | null, userId: string | null) {
  // Neuer Lead bekommt den Auto-Tag und startet damit die passende E-Mail-Kette.
  if (newsletterEnabled()) await autoTagNewLead(tenantId, leadId).catch((err) => console.error("[chains]", err));
  // Push parallel zum E-Mail-Versand, damit der Eingang nicht auf SMTP warten muss.
  await Promise.all([notifyLeadPush(tenantId, leadId, name, phone, userId).catch(err=>console.error("[push]",err)), (async()=>{
    const masterEmail = await sendMasterLeadMail(leadId).catch((err) => { console.error("[mail:master]", err); return null; });
    await sendLeadNotificationMail(tenantId, leadId, masterEmail ?? undefined).catch((err) => console.error("[mail]", err));
    if (userId) await sendAssigneeLeadMail(leadId).catch((err) => console.error("[mail]", err));
  })()]);
}

async function notifyLeadPush(tenantId:string,leadId:string,name:string|null,phone:string|null,userId:string|null) {
  const admins = await db.user.findMany({ where: { tenantId, role: "ADMIN", active: true }, select: { id: true } });
  const recipients = new Map<string, { url: string; body: string }>();
  const leadName = name ?? "Unbekannt";
  const url = tenantPath(PLATFORM_TENANT_SLUG, `/leads/${leadId}`);
  const body = `${leadName}${phone ? ` · ${phone}` : ""}`;
  for (const u of admins) recipients.set(u.id, { url, body });
  if (userId) recipients.set(userId, { url, body });
  await Promise.all(
    [...recipients].map(([id, { url, body }]) =>
      sendPushToUser(id, { title: "Neuer Google Ads Lead", body, url, tag: `lead-${leadId}` }).catch((err) => console.error("[push]", err)),
    ),
  );
}
