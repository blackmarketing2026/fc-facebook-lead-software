import { describe, expect, it } from "vitest";
import { leadContactLinks } from "../src/lib/lead-contact";

describe("mobile lead contact links", () => {
  it("normalizes German numbers and prefills an editable WhatsApp greeting", () => {
    const links = leadContactLinks("0176 12345678", "Max Mustermann");
    expect(links.call).toBe("tel:017612345678");
    const whatsapp = new URL(links.whatsapp!);
    expect(whatsapp.pathname).toBe("/4917612345678");
    expect(whatsapp.searchParams.get("text")).toContain("Moin Max,");
  });
  it("preserves international phone numbers", () => {
    expect(leadContactLinks("+43 660 123456", null).whatsapp).toContain("https://wa.me/43660123456?");
  });
  it("does not offer actions without a number", () => {
    expect(leadContactLinks(null, "Max")).toEqual({ call: null, whatsapp: null });
    expect(leadContactLinks("unbekannt", null)).toEqual({ call: null, whatsapp: null });
  });
});
