import Link from "next/link";
import { PaulaLeadCard } from "@/components/paula-lead-card";
import { LeadQuickActions } from "@/components/lead-quick-actions";
import { leadScope } from "@/lib/access";
import { db } from "@/lib/db";
import { formatDateTime, parseBerlinLocal, TIMEZONE } from "@/lib/format";
import { reminderIcon, reminderLabel } from "@/lib/reminder-types";
import { requireUser } from "@/lib/session";
import { tenantPath } from "@/lib/tenant-paths";

export const metadata = { title: "Start" };

export default async function DashboardPage() {
  const user = await requireUser();
  const t = (path: string) => tenantPath(user.tenant.slug, path);
  const scope = leadScope(user);
  const now = new Date();
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: TIMEZONE }).format(now);
  const tomorrow = new Date(`${today}T00:00:00Z`); tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
  const from = parseBerlinLocal(`${today}T00:00`);
  const to = parseBerlinLocal(`${tomorrow.toISOString().slice(0,10)} 00:00`.replace(" ","T"));
  const reminderScope = { done: false, ...(user.role === "ADMIN" ? { lead: scope } : { userId: user.id, lead: { tenantId: user.tenantId } }) };
  const [leads, todayCount, newCount, appointments, appointmentCount] = await Promise.all([
    db.lead.findMany({ where: scope, orderBy: [{ receivedAt: "desc" },{ id: "desc" }], take: 12, select: { id:true, fullName:true, phone:true, receivedAt:true, stage:{select:{id:true,name:true,isDefault:true}} } }),
    db.lead.count({where:{...scope,receivedAt:{gte:from,lt:to}}}),
    db.lead.count({where:{...scope,stage:{isDefault:true}}}),
    db.reminder.findMany({where:reminderScope, orderBy:{dueAt:"asc"},take:5,include:{lead:{select:{id:true,fullName:true,phone:true}}}}),
    db.reminder.count({where:reminderScope}),
  ]);
  return <div className="paula-page">
    <section className="paula-welcome"><div className="paula-welcome-top"><div><span className="paula-kicker">DEIN LEADCENTER</span><h1>Hallo {user.displayName.split(" ")[0]}</h1><p>Neue Chancen. Kurze Wege.</p></div><span className="paula-live"><i/> Live</span></div><div className="paula-metrics"><Link href={t("/leads")}><span>Heute</span><strong>{todayCount}</strong><small>neue Eingänge</small></Link><Link href={t("/leads?neu=1")}><span>Offen</span><strong>{newCount}</strong><small>neue Leads</small></Link><Link href={t("/calendar")}><span>Termine</span><strong>{appointmentCount}</strong><small>offene Aufgaben</small></Link></div></section>
    <div className="paula-dashboard-grid">
      <section className="min-w-0"><div className="paula-section-head"><div><h2>Aktuelle Leads</h2><p>Neueste zuerst · {leads.length} zuletzt eingegangen</p></div><Link href={t("/leads")} className="paula-text-link">Alle Leads ›</Link></div>
        {leads.length===0 ? <div className="card paula-empty"><span className="paula-avatar">↙</span><strong>Noch keine Leads</strong><p>Neue Anfragen erscheinen automatisch hier.</p></div> : <div className="space-y-3">{leads.map(lead=><PaulaLeadCard key={lead.id} lead={lead} href={t(`/leads/${lead.id}`)}/>)}</div>}
      </section>
      <section className="min-w-0"><div className="paula-section-head"><div><h2>Nächste Aufgaben</h2><p>Rückrufe & Termine</p></div><Link className="paula-text-link" href={t("/calendar")}>Kalender ›</Link></div>
        {appointments.length===0 ? <div className="card paula-empty"><span className="paula-avatar">◷</span><strong>Alles erledigt</strong><p>Plane einen neuen Termin im Kalender.</p><Link className="btn-primary" href={t("/calendar")}>Zum Kalender</Link></div> : <div className="space-y-3">{appointments.map(r=><article key={r.id} className="card p-4"><div className="flex items-center gap-3"><span className="paula-avatar">{reminderIcon(r.type)}</span><div className="min-w-0 flex-1"><Link className="font-bold break-words" href={t(`/leads/${r.lead.id}`)}>{r.lead.fullName||"Lead"}</Link><p className="text-sm text-slate-500">{r.title||reminderLabel(r.type)}</p><p className={`mt-1 text-xs ${r.dueAt<now?"text-red-600":"text-slate-500"}`}>{r.dueAt<now?"Überfällig · ":""}{formatDateTime(r.dueAt)}</p></div></div><div className="mt-3"><LeadQuickActions id={r.lead.id} name={r.lead.fullName} phone={r.lead.phone}/></div></article>)}</div>}
      </section>
    </div>
  </div>;
}
