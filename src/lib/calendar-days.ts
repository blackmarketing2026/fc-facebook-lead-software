export function validCalendarDay(value: unknown): value is string {
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number(value.slice(0,4))<1900||Number(value.slice(0,4))>2100) return false;
  const date=new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
export const utcCalendarDate = (day:string) => new Date(`${day}T00:00:00Z`);
export function addCalendarDays(day:string,n:number){const date=utcCalendarDate(day);date.setUTCDate(date.getUTCDate()+n);return date.toISOString().slice(0,10);}
export function mondayOf(day:string){return addCalendarDays(day,-((utcCalendarDate(day).getUTCDay()+6)%7));}
