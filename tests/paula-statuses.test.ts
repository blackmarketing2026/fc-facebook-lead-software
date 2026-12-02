import {describe,expect,it} from "vitest";
import {PAULA_STAGES,paulaStatus} from "../src/lib/paula-statuses";
import {WHATSAPP_TEMPLATES} from "../src/lib/whatsapp-templates";

describe("Paula lead workflow",()=>{
  it("provides exactly the four statuses in order",()=>expect(PAULA_STAGES.map(s=>s.name)).toEqual(["Neuer Lead","Erstkontakt","Angebot erhalten","Abgeschlossen"]));
  it("retains the original stage IDs",()=>expect(paulaStatus("stage_gekauft")?.name).toBe("Abgeschlossen"));
  it("includes the product price and direct booking link in copyable messages",()=>{
    expect(WHATSAPP_TEMPLATES[0].text).toContain("300 € monatlich zzgl. MwSt.");
    expect(WHATSAPP_TEMPLATES.find(t=>t.id==="booking")?.text).toContain("https://buy.stripe.com/cNi00i10VbMT2Cc5yy77O0f");
  });
});
