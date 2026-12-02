import Link from "next/link";
import { LeadQuickActions } from "@/components/lead-quick-actions";
import { leadScope } from "@/lib/access";
import { db } from "@/lib/db";
import { formatDateTime, parseBerlinLocal, TIMEZONE } from "@/lib/format";
import { googleCalendarUrl } from "@/lib/ics";
import { reminderEvent } from "@/lib/reminder-calendar";
import { REMINDER_LEAD_MINUTES, reminderIcon, reminderLabel } from "@/lib/reminder-types";
import { requireUser } from "@/lib/session";
import { tenantPath } from "@/lib/tenant-paths";
import { ReminderActions } from "../leads/[id]/lead-controls";

export const metadata = { title: "Dashboard" };

function startOfBerlinDay(offsetDays = 0): Date {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: TIMEZONE }).format(new Date());
  return new Date(parseBerlinLocal(`${day}T00:00`).getTime() + offsetDays * 24 * 60 * 60 * 1000);
}

export default async function DashboardPage() {
  const user = await requireUser();
  const slug = user.tenant.slug;
  const now = new Date();
  const todayStart = startOfBerlinDay(0);
  const tomorrowStart = startOfBerlinDay(1);
  const soon = new Date(now.getTime() + REMINDER_LEAD_MINUTES * 60 * 1000);
  const isAdmin = user.role === "ADMIN";

  const newLeadWhere = { ...leadScope(user), stage: { isDefault: true } };
  const [reminders, newLeads, newLeadCount, reminderCount] = await Promise.all([
    db.reminder.findMany({
      // Vertriebler: eigene Termine. Admin: alle offenen Termine des Dashboards (Hauptaccount: aller Dashboards).
      where: { done: false, ...(isAdmin ? { lead: leadScope(user) } : { userId: user.id, lead: { tenantId: user.tenantId } }) },
      orderBy: { dueAt: "asc" },
      take: 30,
      include: {
        lead: { select: { id: true, fullName: true, phone: true, email: true } },
        user: { select: { displayName: true } },
      },
    }),
    db.lead.findMany({
      where: newLeadWhere,
      orderBy: { receivedAt: "desc" },
      take: 20,
      select: { id: true, fullName: true, phone: true, receivedAt: true },
    }),
    db.lead.count({ where: newLeadWhere }),
    db.reminder.count({ where: { done: false, ...(isAdmin ? { lead: leadScope(user) } : { userId: user.id, lead: { tenantId: user.tenantId } }) } }),
  ]);

  return (
    <div className="dashboard-mobile space-y-4 md:space-y-6">
      <section className="tenant-hero dashboard-hero"><div><span className="tenant-hero-kicker">PAULA · LEAD CENTER</span><h1>Hallo {user.displayName.split(" ")[0]}</h1><p>Neue Anfragen im Blick. Direkt Kontakt aufnehmen.</p></div><div className="tenant-hero-counts"><Link href={tenantPath(slug, "/leads?ansicht=tabelle")}><strong>{newLeadCount}</strong><span>Neue Leads</span></Link><Link href={tenantPath(slug, "/calendar")}><strong>{reminderCount}</strong><span>Offene Termine</span></Link></div></section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-4 sm:p-5 lg:order-2">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h2 className="font-semibold">📅 Die nächsten Termine</h2>
            <Link href={tenantPath(slug, "/calendar")} className="text-sm text-blue-700 hover:underline">
              Kalender →
            </Link>
          </div>
          <p className="mb-4 text-sm text-slate-500">
            {isAdmin ? "Alle offenen Termine und Aufgaben im Dashboard" : "Deine Termine und Aufgaben"}, chronologisch. Du wirst{" "}
            {REMINDER_LEAD_MINUTES} Minuten vorher erinnert.
          </p>
          {reminders.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Keine offenen Termine.</p>
          ) : (
            <ul className="space-y-2">
              {reminders.map((r) => {
                const overdue = r.dueAt < now;
                const imminent = !overdue && r.dueAt <= soon;
                const today = !overdue && r.dueAt < tomorrowStart;
                return (
                  <li
                    key={r.id}
                    className={`rounded-lg border p-3 ${
                      overdue
                        ? "border-red-200 bg-red-50"
                        : imminent
                          ? "border-amber-400 bg-amber-50 ring-2 ring-amber-200"
                          : today
                            ? "border-amber-200 bg-amber-50"
                            : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link href={tenantPath(slug, `/leads/${r.lead.id}`)} className="font-medium text-blue-700 hover:underline">
                        {r.lead.fullName ?? "Lead"}
                      </Link>
                      <span className={`text-xs font-medium ${overdue ? "text-red-700" : today ? "text-amber-800" : "text-slate-500"}`}>
                        {overdue ? "Überfällig · " : imminent ? "⏰ Gleich · " : today ? "Heute · " : ""}
                        {formatDateTime(r.dueAt)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-sm text-slate-600">
                      {reminderIcon(r.type)} {reminderLabel(r.type)}
                      {r.title !== reminderLabel(r.type) && ` · ${r.title}`}
                      {r.comment && ` – ${r.comment}`}
                      {isAdmin && <span className="text-slate-400"> · {r.user.displayName}</span>}
                    </div>
                    <div className="mt-2 space-y-2">
                      {r.lead.phone && <p className="text-sm text-slate-600">{r.lead.phone}</p>}
                      <LeadQuickActions id={r.lead.id} name={r.lead.fullName} phone={r.lead.phone} />
                      <ReminderActions reminderId={r.id} done={false} googleUrl={googleCalendarUrl(reminderEvent(r, slug))} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card order-first p-4 sm:p-5 lg:order-1">
          <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">Neue Leads <span className="badge bg-orange-50 text-orange-800">{newLeadCount}</span></h2><Link href={tenantPath(slug, "/leads?ansicht=tabelle")} className="text-sm font-semibold text-blue-700">Alle →</Link></div>
          <p className="mb-3 text-sm text-slate-500">Neueste Anfragen zuerst.</p>
          {newLeads.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Keine neuen Leads.</p>
          ) : (
            <ul className="space-y-3">
              {newLeads.map((l) => (
                <li key={l.id} className="dashboard-lead-card">
                  <Link href={tenantPath(slug, `/leads/${l.id}`)} className="flex items-center justify-between gap-3">
                    <div className="min-w-0"><p className="break-words text-base font-semibold text-slate-900">{l.fullName ?? "Unbekannt"}</p><p className="mt-0.5 text-sm text-slate-600">{l.phone || "Keine Telefonnummer"}</p></div>
                    <span className="shrink-0 text-xl text-slate-400" aria-hidden="true">›</span>
                  </Link>
                  <p className="my-2 text-xs text-slate-500">Eingang: {formatDateTime(l.receivedAt)}</p>
                  <LeadQuickActions id={l.id} name={l.fullName} phone={l.phone} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <div className="grid gap-3 sm:grid-cols-3"><Link href={tenantPath(slug, "/leads")} className="card quick-link"><span className="quick-link-icon">↗</span><span><strong>Pipeline</strong><small>Kontakte und Status</small></span></Link><Link href={tenantPath(slug, "/calendar")} className="card quick-link"><span className="quick-link-icon">◷</span><span><strong>Kalender</strong><small>Heute und demnächst</small></span></Link><Link href={tenantPath(slug, "/contacts")} className="card quick-link"><span className="quick-link-icon">✓</span><span><strong>Kontaktcloud</strong><small>Alle Kontakte im Blick</small></span></Link></div>

      {user.role === "ADMIN" && <AdminStats tenantId={user.tenantId} slug={slug} todayStart={todayStart} />}
    </div>
  );
}

async function AdminStats({ tenantId, slug, todayStart }: { tenantId: string; slug: string; todayStart: Date }) {
  const weekStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
  const [today, week, stages, latest] = await Promise.all([
    db.lead.count({ where: { tenantId, receivedAt: { gte: todayStart } } }),
    db.lead.count({ where: { tenantId, receivedAt: { gte: weekStart } } }),
    db.pipelineStage.findMany({ where: { tenantId }, orderBy: { position: "asc" }, select: { id: true, name: true, _count: { select: { leads: true } } } }),
    db.lead.findMany({
      where: { tenantId },
      orderBy: { receivedAt: "desc" },
      take: 8,
      include: { stage: { select: { name: true } } },
    }),
  ]);
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="card p-5 lg:col-span-1">
        <h2 className="mb-3 font-semibold">Neue Leads</h2>
        <table className="dashboard-stats-table w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            <tr><td className="py-2">Heute</td><td className="py-2 text-right tabular-nums">{today}</td></tr>
            <tr><td className="py-2">Letzte 7 Tage</td><td className="py-2 text-right tabular-nums">{week}</td></tr>
          </tbody>
        </table>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">Pipeline</h2>
        <ul className="space-y-2 text-sm">
          {stages.map((s) => (
            <li key={s.id} className="flex items-center justify-between">
              <Link href={tenantPath(slug, `/leads?ansicht=tabelle&phase=${s.id}`)} className="hover:underline">
                {s.name}
              </Link>
              <span className="tabular-nums">{s._count.leads}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">Zuletzt eingegangen</h2>
        <ul className="divide-y divide-slate-100 text-sm">
          {latest.map((l) => (
            <li key={l.id} className="py-2">
              <div className="flex items-center justify-between gap-2">
                <Link href={tenantPath(slug, `/leads/${l.id}`)} className="truncate font-medium text-blue-700 hover:underline">
                  {l.fullName ?? "Unbekannt"}
                </Link>
                <span className="badge bg-slate-100 text-slate-700">{l.stage?.name ?? "–"}</span>
              </div>
              <div className="text-xs text-slate-500">
                {formatDateTime(l.receivedAt)}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
