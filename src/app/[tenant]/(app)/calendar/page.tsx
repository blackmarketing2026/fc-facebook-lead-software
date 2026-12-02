import type { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import Link from "next/link";
import { LeadQuickActions } from "@/components/lead-quick-actions";
import { leadScope } from "@/lib/access";
import { db } from "@/lib/db";
import { formatTime, parseBerlinLocal, TIMEZONE } from "@/lib/format";
import { formatDuration, reminderIcon, reminderLabel } from "@/lib/reminder-types";
import { googleCalendarUrl } from "@/lib/ics";
import { reminderEvent } from "@/lib/reminder-calendar";
import { requireUser } from "@/lib/session";
import { tenantPath } from "@/lib/tenant-paths";
import { addCalendarDays,mondayOf,utcCalendarDate,validCalendarDay } from "@/lib/calendar-days";
import { CalendarSubscription } from "./calendar-subscription";
import { CalendarPlanner } from "./calendar-planner";
import { ReminderActions } from "../leads/[id]/lead-controls";

export const metadata = { title: "Kalender" };
const berlinDay = new Intl.DateTimeFormat("sv-SE",{timeZone:TIMEZONE});
const weekday = new Intl.DateTimeFormat("de-DE",{timeZone:"UTC",weekday:"short"});
const longDay = new Intl.DateTimeFormat("de-DE",{timeZone:"UTC",weekday:"long",day:"numeric",month:"long"});
const month = new Intl.DateTimeFormat("de-DE",{timeZone:"UTC",month:"long",year:"numeric"});

async function requestOrigin(){const h=await headers();const host=h.get("x-forwarded-host")??h.get("host")??"localhost:3000";return `${h.get("x-forwarded-proto")??(host.startsWith("localhost")?"http":"https")}://${host}`;}

export default async function CalendarPage(props:PageProps<"/[tenant]/calendar">){
  const user=await requireUser();
  const slug=user.tenant.slug;
  const {day,week}=await props.searchParams;
  const now=new Date();const today=berlinDay.format(now);
  const selected=validCalendarDay(day)?day:validCalendarDay(week)?week:today;
  const monday=mondayOf(selected),days=Array.from({length:7},(_,i)=>addCalendarDays(monday,i));
  const from=parseBerlinLocal(`${monday}T00:00`),to=parseBerlinLocal(`${addCalendarDays(monday,7)}T00:00`);
  const scope:Prisma.ReminderWhereInput=user.role==="ADMIN"?{lead:leadScope(user)}:{userId:user.id,lead:{tenantId:user.tenantId}};
  const [reminders,me,leads]=await Promise.all([
    db.reminder.findMany({where:{...scope,dueAt:{gte:from,lt:to}},orderBy:{dueAt:"asc"},include:{lead:{select:{id:true,fullName:true,phone:true,email:true}},user:{select:{displayName:true}}}}),
    db.user.findUniqueOrThrow({where:{id:user.id},select:{calendarToken:true}}),
    db.lead.findMany({where:leadScope(user),orderBy:{receivedAt:"desc"},select:{id:true,fullName:true,phone:true}}),
  ]);
  const dateLink=(d:string)=>`${tenantPath(slug,"/calendar")}?day=${d}`;
  const dayItems=reminders.filter(r=>berlinDay.format(r.dueAt)===selected);
  return <div className="paula-page"><div className="paula-page-heading"><span className="paula-kicker">DEIN ZEITPLAN</span><h1>Kalender</h1><p>Rückrufe, Nachrichten und Termine organisieren.</p></div>
    <section className="card paula-calendar"><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold">{month.format(utcCalendarDate(selected))}</h2><div className="flex gap-1"><Link href={dateLink(addCalendarDays(selected,-7))} className="paula-icon-button" aria-label="Vorherige Woche">‹</Link><Link href={dateLink(today)} className="btn-secondary">Heute</Link><Link href={dateLink(addCalendarDays(selected,7))} className="paula-icon-button" aria-label="Nächste Woche">›</Link></div></div><div className="paula-week">{days.map(d=>{const count=reminders.filter(r=>!r.done&&berlinDay.format(r.dueAt)===d).length;return <Link key={d} href={dateLink(d)} aria-current={d===selected?"date":undefined} className={`paula-day ${d===selected?"is-selected":""} ${d===today?"is-today":""}`}><small>{weekday.format(utcCalendarDate(d)).replace(".","")}</small><strong>{utcCalendarDate(d).getUTCDate()}</strong><span className={count?"has-events":""}>{count?count:"·"}</span></Link>;})}</div><form action={tenantPath(slug,"/calendar")} className="flex gap-2"><input className="input min-w-0 flex-1" type="date" name="day" defaultValue={selected} aria-label="Datum auswählen"/><button className="btn-secondary">Springen</button></form></section>
    <div className="paula-calendar-grid"><section className="min-w-0"><div className="paula-section-head"><div><h2>{selected===today?"Heute":longDay.format(utcCalendarDate(selected))}</h2><p>{dayItems.filter(r=>!r.done).length} offene Aufgaben</p></div></div>{dayItems.length===0?<div className="card paula-empty"><span className="paula-avatar">◷</span><strong>Keine Termine geplant</strong><p>Du hast an diesem Tag noch nichts eingetragen.</p></div>:<div className="space-y-3">{dayItems.map(r=><article key={r.id} className={`card paula-agenda-item ${r.done?"is-done":""}`}><div className="paula-time"><strong>{formatTime(r.dueAt)}</strong><small>{formatDuration(r.durationMinutes)}</small></div><div className="min-w-0 flex-1"><Link href={tenantPath(slug,`/leads/${r.lead.id}`)} className="font-bold break-words">{r.lead.fullName??"Lead"} ›</Link><p className="text-sm text-slate-600">{reminderIcon(r.type)} {r.title||reminderLabel(r.type)}</p>{r.comment&&<p className="mt-1 break-words text-sm text-slate-500">{r.comment}</p>}{r.done?<span className="paula-status">Erledigt</span>:r.dueAt<now?<span className="paula-status bg-red-50 text-red-700">Überfällig</span>:null}{!r.done&&<div className="mt-3"><LeadQuickActions id={r.lead.id} name={r.lead.fullName} phone={r.lead.phone}/></div>}<div className="mt-3"><ReminderActions reminderId={r.id} done={r.done} googleUrl={googleCalendarUrl(reminderEvent(r,slug))}/></div></div></article>)}</div>}</section><aside className="space-y-3 min-w-0"><CalendarPlanner key={selected} leads={leads} day={selected}/><details className="card p-4"><summary className="cursor-pointer font-semibold">Kalender verbinden</summary><div className="mt-3"><CalendarSubscription feedUrl={me.calendarToken?`${await requestOrigin()}${tenantPath(slug,`/api/calendar/${me.calendarToken}.ics`)}`:null}/></div></details></aside></div>
  </div>;
}
