const pacific=(ms:number)=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(ms);
export function windowDates(start:string,end:string) {
  const a=Date.parse(start),b=Date.parse(end);
  if(!Number.isFinite(a)||!Number.isFinite(b)||b<a)throw Error('Invalid operating window');
  const days=new Set<string>([pacific(a),pacific(b)]);
  for(let at=a;at<=b;at+=3600000)days.add(pacific(at));
  return [...days].sort();
}
