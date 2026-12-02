import { after } from "next/server";
import { leadScope } from "@/lib/access";
import { db } from "@/lib/db";
import { formatDateTime, formatTime } from "@/lib/format";
import { REMINDER_LEAD_MINUTES, reminderIcon, reminderLabel } from "@/lib/reminder-types";
import { getCurrentUser } from "@/lib/session";
import { tenantPath } from "@/lib/tenant-paths";
import { processChains } from "@/lib/chains";
import { checkReminders } from "@/worker/reminders";
import { newsletterEnabled } from "@/lib/newsletter-feature";

/** Neue Leads erscheinen so lange in der Glocke, bis sie bearbeitet sind – höchstens aber 7 Tage. */
const NEW_LEAD_DAYS = 7;

// Termin-Erinnerungen (Push/E-Mail) auch ohne externen Cron auslösen, solange jemand die App offen hat –
// höchstens einmal pro Minute und Server-Instanz.
let lastReminderCheck = 0;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Nicht angemeldet" }, { status: 401 });

  if (Date.now() - lastReminderCheck > 60_000) {
    lastReminderCheck = Date.now();
    after(() => checkReminders().catch((err) => console.error("[reminders]", err)));
    if (newsletterEnabled()) after(() => processChains().catch((err) => console.error("[chains]", err)));
  }

  const now = new Date();
  const soon = new Date(now.getTime() + REMINDER_LEAD_MINUTES * 60 * 1000);
  // Vertriebler: eigene Leads, Admin: alle.
  const newLeadWhere = {
    ...leadScope(user),
    stage: { isDefault: true },
    createdAt: { gte: new Date(now.getTime() - NEW_LEAD_DAYS * 24 * 60 * 60 * 1000) },
  };
  const [reminders, newLeads, newLeadCount] = await Promise.all([
    db.reminder.findMany({
      where: { userId: user.id, done: false, dueAt: { lte: soon }, lead: { tenantId: user.tenantId } },
      orderBy: { dueAt: "asc" },
      include: { lead: { select: { id: true, fullName: true, phone: true } } },
      take: 20,
    }),
    db.lead.findMany({
      where: newLeadWhere,
      orderBy: { createdAt: "desc" },
      select: { id: true, fullName: true, phone: true, receivedAt: true },
      take: 30,
    }),
    db.lead.count({ where: newLeadWhere }),
  ]);

  const items = [
    ...reminders.map((r) => ({
      id: r.id,
      kind: "reminder" as const,
      icon: reminderIcon(r.type),
      title: `${reminderLabel(r.type)}: ${r.lead.fullName ?? "Lead"}`,
      subtitle: r.dueAt < now ? `Überfällig seit ${formatDateTime(r.dueAt)}` : `Um ${formatTime(r.dueAt)} Uhr`,
      href: tenantPath(user.tenant.slug, `/leads/${r.lead.id}`),
      overdue: r.dueAt < now,
      dueAt: r.dueAt.toISOString(),
      leadId: r.lead.id,
      name: r.lead.fullName,
      phone: r.lead.phone,
    })),
    ...newLeads.map((l) => ({
      id: l.id,
      kind: "lead" as const,
      icon: "✨",
      title: `Neuer Lead: ${l.fullName ?? "Unbekannt"}`,
      subtitle: `Eingang ${formatDateTime(l.receivedAt)}`,
      href: tenantPath(user.tenant.slug, `/leads/${l.id}`),
      leadId: l.id,
      name: l.fullName,
      phone: l.phone,
    })),
  ];
  return Response.json({ count: reminders.length + newLeadCount, items });
}
