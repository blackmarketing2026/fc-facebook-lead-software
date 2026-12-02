import { processChains } from "@/lib/chains";
import { isAuthorizedCron } from "@/lib/cron";
import { newsletterEnabled } from "@/lib/newsletter-feature";

export const maxDuration = 60;

/** Verarbeitet fällige E-Mail-Ketten (Aufruf wie bei den anderen Cron-Routen, minütlich). */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return Response.json({ error: "Nicht autorisiert" }, { status: 401 });
  if (!newsletterEnabled()) return Response.json({ ok: true, disabled: true, runs: 0, sent: 0, failed: 0, finished: 0 });
  return Response.json({ ok: true, ...(await processChains()) });
}
