import {describe,expect,it} from "vitest";
import {addCalendarDays,mondayOf,validCalendarDay} from "../src/lib/calendar-days";

describe("calendar day navigation",()=>{
  it("handles crossings of months and years",()=>{expect(addCalendarDays("2026-12-31",1)).toBe("2027-01-01");expect(mondayOf("2026-12-06")).toBe("2026-11-30");});
  it("does not skip or duplicate dates at DST boundaries",()=>{expect(addCalendarDays("2026-03-28",2)).toBe("2026-03-30");expect(addCalendarDays("2026-10-24",2)).toBe("2026-10-26");});
  it("rejects invalid date routes",()=>{expect(validCalendarDay("2026-02-31")).toBe(false);expect(validCalendarDay("invalid")).toBe(false);expect(validCalendarDay("2024-02-29")).toBe(true);});
});
