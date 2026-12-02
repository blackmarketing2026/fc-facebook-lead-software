import { requireUser } from "@/lib/session";
import { NotificationCenter } from "@/components/notification-center";

export const metadata = { title: "Benachrichtigungen" };

export default async function NotificationsPage() {
  const user = await requireUser();
  return <NotificationCenter tenant={user.tenant.slug}/>;
}
