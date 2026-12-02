import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import { LeadQuickActions } from "./lead-quick-actions";
import { paulaStatus } from "@/lib/paula-statuses";

export type PaulaLead = { id: string; fullName: string | null; phone: string | null; receivedAt: Date; stage?: { id: string; name: string; isDefault: boolean } | null };

export function PaulaLeadCard({ lead, href }: { lead: PaulaLead; href: string }) {
  const name = lead.fullName || "Unbekannt";
  const initials = name.trim().split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join("");
  const status=paulaStatus(lead.stage?.id);
  return <article className="card paula-lead-card">
    <Link href={href} className="paula-lead-main">
      <span className={`paula-avatar ${lead.stage?.isDefault ? "is-new" : ""}`} aria-hidden="true">{initials}</span>
      <div className="min-w-0 flex-1"><div className="font-bold text-[15px] break-words">{name}</div><div className="mt-1 break-all text-sm text-slate-500">{lead.phone || "Keine Telefonnummer"}</div><div className="mt-1 text-[11px] text-slate-500">{formatDateTime(lead.receivedAt)}</div></div>
      <div className="flex shrink-0 flex-col items-end gap-2"><span className={`paula-status ${status ? `stage-${status.color}` : ""}`}>{status?.name || lead.stage?.name || "Ohne Status"}</span><span className="text-xl leading-none text-slate-400" aria-hidden="true">›</span></div>
    </Link>
    <div className="paula-lead-actions"><LeadQuickActions id={lead.id} name={lead.fullName} phone={lead.phone}/></div>
  </article>;
}
