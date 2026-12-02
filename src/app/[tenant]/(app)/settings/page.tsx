import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { tenantPath } from "@/lib/tenant-paths";

export const metadata = { title: "Einstellungen" };

export default async function SettingsIndex() {
  const user = await requireAdmin();
  const pages = [
    { path: "/settings/intake", label: "Lead-Empfang", description: "Postfach und Importregeln", icon: "↙" },
    { path: "/settings/mailbox", label: "Postfach", description: "Importprotokoll und manueller Import", icon: "✉" },
    { path: "/settings/smtp", label: "SMTP", description: "E-Mail-Versand für Mitteilungen", icon: "↗" },
    { path: "/settings/notifications", label: "Benachrichtigungen", description: "Push und Benachrichtigungs-Einstellungen", icon: "◉" },
    { path: "/leads?ansicht=pipeline", label: "Lead-Status verwalten", description: "Status und Reihenfolge bearbeiten", icon: "≡" },
  ];
  return <div className="paula-page"><div className="paula-page-heading"><span className="paula-kicker">VERWALTUNG</span><h1>Einstellungen</h1><p>Alles rund um dein Leadcenter.</p></div><div className="space-y-3">{pages.map(p=><Link className="card paula-settings-link" key={p.path} href={tenantPath(user.tenant.slug,p.path)}><span className="paula-avatar">{p.icon}</span><div className="min-w-0 flex-1"><strong>{p.label}</strong><p className="text-sm text-slate-500">{p.description}</p></div><span className="text-xl text-slate-400">›</span></Link>)}</div></div>;
}
