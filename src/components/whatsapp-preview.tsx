"use client";

import { useId, useRef, useState } from "react";
import { trackContact } from "@/app/actions/leads";

export function WhatsAppPreview({ id, href, className }: { id: string; href: string; className: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fieldId = useId();
  const original = new URL(href).searchParams.get("text") ?? "";
  const [message, setMessage] = useState(original);
  const url = new URL(href);
  url.searchParams.set("text", message);
  return <>
    <button type="button" className={className} onClick={() => { setMessage(original); dialog.current?.showModal(); }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-4.9A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M9 8.5c.6-.6 1.2 1.8 1.5 2l-.8.8c.5 1.1 1.4 2 2.5 2.5l.8-.8c.6.1 2.1 1 2.1 1.4 0 1.2-1.8 1.9-3.1 1.4-2.7-1-4.5-3-5-5-.2-1 .6-2.3 2-2.3Z"/></svg> WhatsApp
    </button>
    <dialog ref={dialog} className="paula-dialog" aria-label="WhatsApp-Nachricht vorbereiten">
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Nachricht vorbereiten</h2><button type="button" className="paula-icon-button" aria-label="Schließen" onClick={() => dialog.current?.close()}>×</button></div>
      <p className="my-3 text-sm text-slate-500">Du kannst den Text vor dem Öffnen von WhatsApp bearbeiten.</p>
      <label className="label" htmlFor={fieldId}>Textvorschau</label>
      <textarea id={fieldId} className="input min-h-48 resize-y" value={message} onChange={(e) => setMessage(e.target.value)} />
      <div className="mt-4 grid grid-cols-2 gap-2"><button className="btn-secondary" onClick={() => dialog.current?.close()}>Abbrechen</button><a className="lead-action lead-action-whatsapp" href={url.href} target="_blank" rel="noopener noreferrer" onClick={() => { void trackContact(id, "whatsapp").catch(() => {}); dialog.current?.close(); }}>WhatsApp öffnen ↗</a></div>
    </dialog>
  </>;
}
