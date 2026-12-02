import { telHref, whatsappNumber } from "./format";

export function leadContactLinks(phone: string | null, fullName: string | null) {
  const number = phone?.trim() ?? "";
  if (!/\d/.test(number)) return { call: null, whatsapp: null };
  const firstName = fullName?.trim().split(/\s+/)[0];
  const message = `Moin${firstName ? ` ${firstName}` : ""}, vielen Dank für deine Anfrage bei Function Concept. Wann passt dir ein kurzes Telefonat?`;
  const wa = whatsappNumber(number);
  return {
    call: telHref(number),
    whatsapp: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}` : null,
  };
}
