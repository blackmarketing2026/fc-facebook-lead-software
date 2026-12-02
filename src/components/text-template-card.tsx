"use client";

import { useId, useRef, useState } from "react";

export function TextTemplateCard({title,description,icon,text}:{title:string;description:string;icon:string;text:string}) {
  const [copied,setCopied]=useState(false);
  const [manual,setManual]=useState(false);
  const field=useRef<HTMLTextAreaElement>(null);
  const id=useId();
  async function copy(){
    setCopied(false);setManual(false);
    try { await navigator.clipboard.writeText(text);setCopied(true); }
    catch { field.current?.focus();field.current?.select();try{if(document.execCommand("copy")){setCopied(true);return;}}catch{}setManual(true); }
  }
  return <article className="card p-4 sm:p-5 space-y-3"><div className="flex items-center gap-3"><span className="paula-avatar">{icon}</span><div className="min-w-0 flex-1"><h2 className="font-bold">{title}</h2><p className="text-xs text-slate-500">{description}</p></div></div><textarea className="input resize-y min-h-56 whitespace-pre-wrap text-sm" id={id} ref={field} readOnly aria-label={title} value={text}/><button type="button" className="lead-action lead-action-whatsapp w-full" onClick={()=>void copy()}>{copied?"✓ Kopiert":"⧉ Text kopieren"}</button><p aria-live="polite" className="text-xs text-slate-500">{copied?"Jetzt in WhatsApp einfügen.":manual?"Text ist markiert. Du kannst ihn manuell kopieren.":"Einmal tippen, dann in WhatsApp einfügen."}</p></article>;
}
