import { telHref, whatsappNumber } from "./format";

export function whatsappGreeting(fullName: string | null): string {
  const firstName = fullName?.trim().split(/\s+/)[0];
  return `Moin${firstName ? ` ${firstName}` : ""}, hier ist Steven.\n\nIst das richtig, dass du dich für die Google-Ads-Dienstleistung eingetragen hast?\n\nBeste Grüße\nSteven`;
}

export function leadContactLinks(phone: string | null, fullName: string | null) {
  const number = phone?.trim() ?? "";
  if (!/\d/.test(number)) return { call: null, whatsapp: null };
  const message = whatsappGreeting(fullName);
  const wa = whatsappNumber(number);
  return {
    call: telHref(number),
    whatsapp: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}` : null,
  };
}
