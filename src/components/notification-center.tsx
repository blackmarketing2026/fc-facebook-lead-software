"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { LeadQuickActions } from "./lead-quick-actions";

type Item = {id:string; kind:"lead"|"reminder"; icon:string; title:string; subtitle:string; href:string; overdue?:boolean; leadId:string; name:string|null; phone:string|null};
type Data = {count:number;items:Item[]};

export function NotificationCenter({tenant}:{tenant:string}) {
  const [data,setData] = useState<Data|null>(null);
  const [error,setError] = useState(false);
  const [filter,setFilter] = useState<"all"|Item["kind"]>("all");
  const load=useCallback(async()=>{try{const response=await fetch(`/${tenant}/api/notifications`,{cache:"no-store"}); if(!response.ok) throw Error(); setData(await response.json());setError(false);}catch{setError(true);}},[tenant]);
  useEffect(()=>{const refresh=()=>void load();const first=window.setTimeout(refresh,0);const timer=window.setInterval(refresh,60000);window.addEventListener("paula:lead-arrived",refresh);return()=>{window.clearTimeout(first);window.clearInterval(timer);window.removeEventListener("paula:lead-arrived",refresh);};},[load]);
  const items=(data?.items??[]).filter(i=>filter==="all"||i.kind===filter);
  return <div className="paula-page"><div className="paula-page-heading flex items-end justify-between gap-3"><div><span className="paula-kicker">DEIN POSTEINGANG</span><h1>Benachrichtigungen</h1><p>{data?`${data.count} offene Hinweise`:"Neue Leads und Erinnerungen"}</p></div><button className="paula-icon-button" type="button" aria-label="Aktualisieren" onClick={()=>void load()}>↻</button></div>
    <nav className="paula-filter-strip" aria-label="Benachrichtigungen filtern">{([{id:"all",name:"Alle"},{id:"lead",name:"Neue Leads"},{id:"reminder",name:"Termine"}] as const).map(f=><button type="button" key={f.id} onClick={()=>setFilter(f.id)} aria-pressed={filter===f.id} className={`paula-filter ${filter===f.id?"is-active":""}`}>{f.name}</button>)}</nav>
    {error&&<div className="card p-4 text-sm text-red-700" role="alert">Benachrichtigungen konnten nicht geladen werden. <button className="font-bold underline" onClick={()=>void load()}>Erneut versuchen</button></div>}
    {!data&&!error?<div className="card paula-empty" role="status">Wird geladen …</div>:data&&items.length===0?<div className="card paula-empty"><span className="paula-avatar">✓</span><strong>Alles auf dem neuesten Stand</strong><p>Hier erscheinen neue Anfragen und fällige Erinnerungen.</p></div>:<div className="space-y-3">{items.map(i=><article key={i.kind+i.id} className="card paula-lead-card"><Link href={i.href} className="paula-lead-main"><span className={`paula-avatar ${i.kind==="lead"?"is-new":""}`}>{i.icon}</span><div className="min-w-0 flex-1"><span className="paula-kicker">{i.kind==="lead"?"NEUE ANFRAGE":"ERINNERUNG"}</span><p className="font-bold break-words">{i.title}</p>{i.phone&&<p className="text-sm text-slate-500">{i.phone}</p>}<p className={`text-xs ${i.overdue?"text-red-600":"text-slate-500"}`}>{i.subtitle}</p></div><span className="text-xl text-slate-400">›</span></Link>{i.phone&&<div className="paula-lead-actions"><LeadQuickActions id={i.leadId} name={i.name} phone={i.phone}/></div>}</article>)}</div>}
  </div>;
}
