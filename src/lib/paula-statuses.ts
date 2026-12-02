export const PAULA_STAGES = [
  {id:"stage_neukunde", name:"Neuer Lead", color:"new"},
  {id:"stage_erstkontakt", name:"Erstkontakt", color:"contacted"},
  {id:"stage_angebot", name:"Angebot erhalten", color:"offered"},
  {id:"stage_gekauft", name:"Abgeschlossen", color:"closed"},
] as const;
export const PAULA_STAGE_IDS = PAULA_STAGES.map(s=>s.id) as string[];
export function paulaStatus(id:string|undefined|null){return PAULA_STAGES.find(s=>s.id===id);}
