/** Paused by default; re-enable deliberately via server environment only. */
export function newsletterEnabled(): boolean {
  return process.env.PAULA_ENABLE_NEWSLETTER === "true";
}

export const NEWSLETTER_DISABLED = "Newsletter und Tags sind derzeit deaktiviert.";
