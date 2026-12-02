import { describe, expect, it } from "vitest";
import { leadContactLinks, whatsappGreeting } from "../src/lib/lead-contact";

describe("mobile lead contact links", () => {
  it("normalizes German numbers and prefills an editable WhatsApp greeting", () => {
    const links = leadContactLinks("0176 12345678", "Max Mustermann");
    expect(links.call).toBe("tel:017612345678");
    const whatsapp = new URL(links.whatsapp!);
    expect(whatsapp.pathname).toBe("/4917612345678");
    expect(whatsapp.searchParams.get("text")).toBe("Moin Max, hier ist Steven.\n\nIst das richtig, dass du dich für die Google-Ads-Dienstleistung eingetragen hast?\n\nBeste Grüße\nSteven");
  });
  it("preserves international phone numbers", () => {
    expect(leadContactLinks("+43 660 123456", null).whatsapp).toContain("https://wa.me/43660123456?");
  });
  it("does not offer actions without a number", () => {
    expect(leadContactLinks(null, "Max")).toEqual({ call: null, whatsapp: null });
    expect(leadContactLinks("unbekannt", null)).toEqual({ call: null, whatsapp: null });
  });
  it("uses a greeting without a name when none is available",()=>expect(whatsappGreeting(null)).toMatch(/^Moin, hier ist Steven\./));
});
