import Link from "next/link";
import { PaulaLeadCard } from "@/components/paula-lead-card";
import { db } from "@/lib/db";
import { leadListFilters, leadListWhere } from "@/lib/lead-filters";
import { requireUser } from "@/lib/session";
import { tenantPath } from "@/lib/tenant-paths";
import { PipelineBoard } from "./pipeline-board";

export const metadata = { title: "Leads" };
const PAGE_SIZE = 50;

export default async function LeadsPage(props: PageProps<"/[tenant]/leads">) {
  const user = await requireUser();
  const base = tenantPath(user.tenant.slug, "/leads");
  const sp = await props.searchParams;
  const filters = leadListFilters(sp);
  const stages = await db.pipelineStage.findMany({where:{tenantId:user.tenantId},orderBy:{position:"asc"},select:{id:true,name:true,isDefault:true}});
  const pipeline = sp.ansicht === "pipeline" && user.role === "ADMIN";
  if (sp.neu === "1" && !filters.stage) filters.stage = stages.find(s=>s.isDefault)?.id ?? "";
  const pageNumber = Number(typeof sp.page === "string" ? sp.page : 1);
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? Math.min(pageNumber,100000) : 1;
  const where = leadListWhere(user,pipeline?{...filters,stage:""}:filters);
  const [leads,total] = await Promise.all([
    db.lead.findMany({where,orderBy:[{receivedAt:"desc"},{id:"desc"}],skip:pipeline?0:(page-1)*PAGE_SIZE,take:pipeline?1000:PAGE_SIZE,select:{id:true,fullName:true,phone:true,email:true,receivedAt:true,stageId:true,emailOptOut:true,stage:{select:{name:true,isDefault:true}}}}),
    db.lead.count({where}),
  ]);
  const pages = Math.max(1,Math.ceil(total/PAGE_SIZE));
  const link = (phase=filters.stage,p=1) => {const params=new URLSearchParams(); for(const [k,v] of Object.entries({q:filters.q,phase,from:filters.from,to:filters.to})) if(v) params.set(k,v); if(p>1) params.set("page",String(p)); return `${base}${params.size?`?${params}`:""}`;};
  return <div className="paula-page">
    <div className="paula-page-heading"><span className="paula-kicker">DEINE KONTAKTE</span><h1>{pipeline?"Status verwalten":"Leads"}</h1><p>{total} {total===1?"Lead":"Leads"} · Neueste zuerst</p></div>
    {pipeline ? <><Link className="btn-secondary" href={base}>← Zur Lead-Liste</Link><PipelineBoard stages={stages} leads={leads.map(l=>({id:l.id,fullName:l.fullName,phone:l.phone,email:l.email,receivedAt:l.receivedAt.toISOString(),stageId:l.stageId,optOut:l.emailOptOut}))} base={base} isAdmin/></> : <>
      <form className="paula-search" action={base}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg><input aria-label="Leads suchen" name="q" defaultValue={filters.q} placeholder="Name, Nummer oder E-Mail suchen"/><input type="hidden" name="phase" value={filters.stage}/>{filters.from&&<input type="hidden" name="from" value={filters.from}/ >}{filters.to&&<input type="hidden" name="to" value={filters.to}/ >}<button className="btn-primary">Suchen</button></form>
      <nav className="paula-filter-strip" aria-label="Status filtern"><Link href={link("")} className={`paula-filter ${!filters.stage?"is-active":""}`}>Alle</Link>{stages.map(s=><Link key={s.id} href={link(s.id)} className={`paula-filter ${filters.stage===s.id?"is-active":""}`}>{s.isDefault?"Neu":s.name}</Link>)}</nav>
      <details className="card p-3"><summary className="cursor-pointer text-sm font-semibold text-slate-600">Weitere Filter</summary><form action={base} className="mt-3 grid grid-cols-2 gap-3"><input type="hidden" name="q" value={filters.q}/><input type="hidden" name="phase" value={filters.stage}/><label className="min-w-0"><span className="label">Von</span><input type="date" name="from" defaultValue={filters.from} className="input min-w-0"/></label><label className="min-w-0"><span className="label">Bis</span><input type="date" name="to" defaultValue={filters.to} className="input min-w-0"/></label><button className="btn-primary">Anwenden</button><Link className="btn-secondary" href={base}>Zurücksetzen</Link></form></details>
      {leads.length===0 ? <div className="card paula-empty"><span className="paula-avatar">⌕</span><strong>Keine Leads gefunden</strong><p>Versuche einen anderen Suchbegriff oder Filter.</p><Link className="btn-secondary" href={base}>Alle Leads anzeigen</Link></div> : <div className="space-y-3">{leads.map(lead=><PaulaLeadCard key={lead.id} lead={lead} href={`${base}/${lead.id}`}/>)}</div>}
      {pages>1&&<div className="flex items-center justify-between gap-2 text-sm">{page>1?<Link className="btn-secondary" href={link(filters.stage,page-1)}>← Zurück</Link>:<span/>}<span>Seite {page} von {pages}</span>{page<pages?<Link className="btn-secondary" href={link(filters.stage,page+1)}>Weiter →</Link>:<span/>}</div>}
    </>}
  </div>;
}
