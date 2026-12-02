import { logout } from "@/app/actions/auth";
import Link from "next/link";
import { AppNavigation, type AppLink } from "@/components/app-navigation";
import { LeadWatcher } from "@/components/lead-watcher";
import { NotificationBell } from "@/components/notification-bell";
import { PushSetup } from "@/components/push-setup";
import { requireUser } from "@/lib/session";
import { tenantPath } from "@/lib/tenant-paths";

export default async function AppLayout({ children }: LayoutProps<"/[tenant]">) {
  const initialSince = new Date().toISOString();
  const user = await requireUser();
  const t = (path: string) => tenantPath(user.tenant.slug, path);
  const brand = "Paula";
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  const pushEnabled = Boolean(vapid) && !vapid.startsWith("PLATZHALTER");

  const primary: AppLink[] = [
    { href: t("/dashboard"), label: "Start", icon: "home" },
    { href: t("/notifications"), label: "Benachrichtigungen", icon: "bell" },
    { href: t("/leads"), label: "Leads", icon: "leads" },
    { href: t("/calendar"), label: "Kalender", icon: "calendar" },
    { href: t("/textbausteine"), label: "Textbausteine", icon: "text" },
  ];
  const secondary: AppLink[] = user.role === "ADMIN" ? [
    { href: t("/settings/intake"), label: "Lead-Empfang", icon: "sliders" },
    { href: t("/settings/smtp"), label: "SMTP", icon: "mail" },
    { href: t("/settings/mailbox"), label: "Postfach", icon: "mail" },
    { href: t("/settings/notifications"), label: "Push & E-Mail", icon: "settings" },
  ] : [];

  return <div className="app-shell app-shell--paula">
    <AppNavigation primary={primary} secondary={secondary} master brand={brand} />
    <div className="shell-content">
      <header className="shell-header"><Link href={t("/dashboard")} className="paula-header-brand"><span className="paula-mark">P<span>·</span></span><span className="shell-header-title"><strong>Paula</strong><span className="shell-eyebrow">FUNCTION CONCEPT</span></span></Link><div className="shell-header-actions"><NotificationBell />{user.role === "ADMIN" && <Link href={t("/settings")} className="paula-icon-button" aria-label="Einstellungen"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/></svg></Link>}<form action={logout}><button className="paula-icon-button" title="Abmelden" aria-label="Abmelden"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/></svg></button></form></div></header>
      <PushSetup vapidPublicKey={vapid} />
      <LeadWatcher askPermission={!pushEnabled} initialSince={initialSince} />
      <main className="shell-main">{children}</main>
    </div>
  </div>;
}
