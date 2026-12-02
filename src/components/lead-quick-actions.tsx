"use client";

import { trackContact } from "@/app/actions/leads";
import { leadContactLinks } from "@/lib/lead-contact";

export function LeadQuickActions({ id, name, phone }: { id: string; name: string | null; phone: string | null }) {
  const { call, whatsapp } = leadContactLinks(phone, name);
  if (!call || !whatsapp) return <p className="text-xs text-slate-500">Keine Telefonnummer hinterlegt</p>;
  return (
    <div className="lead-quick-actions">
      <a href={call} onClick={() => void trackContact(id, "call").catch(() => {})} draggable={false} className="lead-action lead-action-call" aria-label={`${name ?? "Lead"} anrufen`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 18 18 0 0 1-7.9-2.8 18 18 0 0 1-6-6 18 18 0 0 1-2.8-8A2 2 0 0 1 5 3h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 2l-1.3 1.3a14 14 0 0 0 5 5l1.3-1.3a2 2 0 0 1 2-.6l2.8.5a2 2 0 0 1 2.3 2.5Z"/></svg>
        Anrufen
      </a>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => void trackContact(id, "whatsapp").catch(() => {})} draggable={false} className="lead-action lead-action-whatsapp" aria-label={`WhatsApp an ${name ?? "Lead"} öffnen`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-4.9A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M9 8.5c.6-.6 1.2 1.8 1.5 2l-.8.8c.5 1.1 1.4 2 2.5 2.5l.8-.8c.6.1 2.1 1 2.1 1.4 0 1.2-1.8 1.9-3.1 1.4-2.7-1-4.5-3-5-5-.2-1 .6-2.3 2-2.3Z"/></svg>
        WhatsApp
      </a>
    </div>
  );
}
