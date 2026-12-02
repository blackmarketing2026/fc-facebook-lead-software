import {beforeEach,describe,expect,it,vi} from "vitest";

const {db,getCurrentUser}=vi.hoisted(()=>({db:{lead:{findMany:vi.fn()},activity:{findMany:vi.fn()}},getCurrentUser:vi.fn()}));
vi.mock("@/lib/db",()=>({db}));
vi.mock("@/lib/session",()=>({getCurrentUser}));
vi.mock("@/lib/access",()=>({leadScope:()=>({tenantId:"tenant"})}));

import {GET} from "@/app/[tenant]/api/leads/new/route";

describe("live lead feed",()=>{
  beforeEach(()=>{vi.clearAllMocks();getCurrentUser.mockResolvedValue({id:"user",tenantId:"tenant",tenant:{slug:"function-concept"}});db.activity.findMany.mockResolvedValue([]);});
  it("returns new imports with name, phone and deep link",async()=>{
    db.lead.findMany.mockResolvedValue([{id:"lead1",fullName:"Test Lead",phone:"+4915100000000"}]);
    const response=await GET(new Request("https://example.com/function-concept/api/leads/new?since=2026-12-01T10%3A00%3A00.000Z"));
    const json=await response.json();
    expect(json.leads).toEqual([{id:"lead1",name:"Test Lead",phone:"+4915100000000",href:"/function-concept/leads/lead1",kind:"new"}]);
    expect(db.lead.findMany).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({tenantId:"tenant",createdAt:expect.any(Object)})}));
  });
  it("does not reveal any lead before authentication",async()=>{getCurrentUser.mockResolvedValue(null);const response=await GET(new Request("https://example.com/function-concept/api/leads/new"));expect(response.status).toBe(401);expect(db.lead.findMany).not.toHaveBeenCalled();});
});
