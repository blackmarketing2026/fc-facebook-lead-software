"use client";

import { useState } from "react";
import { ReminderForm } from "../leads/[id]/lead-controls";

type Lead = {id:string;fullName:string|null;phone:string|null};
export function CalendarPlanner({leads,day}:{leads:Lead[];day:string}){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [selected,setSelected]=useState<string|null>(null);
  const lead=leads.find(l=>l.id===selected);
  const filtered=leads.filter(l=>`${l.fullName??""} ${l.phone??""}`.toLowerCase().includes(query.toLowerCase())).slice(0,30);
  return <section className="card p-4 sm:p-5"><button type="button" className="btn-primary w-full" onClick={()=>setOpen(!open)} aria-expanded={open}>{open?"− Planung schließen":"+ Neuen Termin / Aufgabe planen"}</button>{open&&<div className="mt-4 space-y-3"><h2 className="font-bold">Lead auswählen</h2>{lead?<div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"><div><strong>{lead.fullName??"Unbekannt"}</strong><p className="text-xs text-slate-500">{lead.phone}</p></div><button className="btn-secondary" onClick={()=>setSelected(null)}>Ändern</button></div>:<><input className="input" placeholder="Name oder Telefonnummer …" aria-label="Lead suchen" value={query} onChange={e=>setQuery(e.target.value)}/><div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200">{filtered.length===0?<p className="p-3 text-sm text-slate-500">Keine passenden Leads.</p>:filtered.map(l=><button type="button" key={l.id} onClick={()=>setSelected(l.id)} className="block w-full border-b border-slate-100 p-3 text-left hover:bg-slate-50"><strong className="block text-sm">{l.fullName??"Unbekannt"}</strong><small className="text-slate-500">{l.phone}</small></button>)}</div></>}{lead&&<ReminderForm key={`${lead.id}-${day}`} leadId={lead.id} defaultDue={`${day}T10:00`}/>}</div>}</section>;
}
