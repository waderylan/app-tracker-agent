import { mkdir,readFile,writeFile,rename } from 'node:fs/promises';
import { join } from 'node:path';
import { clock,localDate } from '../core/clock.ts';
export async function boundedJson(url:string,init:any={},fetcher=fetch) {
 const response=await fetcher(url,{...init,redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Object.assign(new Error('Remote request failed'),{status:response.status});
 if(!response.body)throw new Error('Missing response');
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try {while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>250000)throw new Error('Remote response too large');chunks.push(value);}}
 finally{await reader.cancel();}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export async function cached(file:string) {
 try{return JSON.parse(await readFile(file,'utf8'));}catch(e:any){if(e.code==='ENOENT')return null;throw new Error('Invalid cache');}
}
export async function saveCache(dir:string,file:string,data:any) {
 await mkdir(dir,{recursive:true});const tmp=file+'.tmp';await writeFile(tmp,JSON.stringify(data),{mode:0o600});await rename(tmp,file);
}
export function condition(code:number) {
 if(code===0)return 'clear';
 if([1,2,3].includes(code))return 'cloudy';
 if([45,48].includes(code))return 'fog';
 if([51,53,55,56,57].includes(code))return 'drizzle';
 if([61,63,65,66,67,80,81,82].includes(code))return 'rain';
 if([71,73,75,77,85,86].includes(code))return 'snow';
 if([95,96,99].includes(code))return 'thunderstorm';
 throw new Error('Invalid weather code');
}
export function createWeatherClient(options:{stateDir:string;clock?:{now():Date};fetch?:typeof fetch}) {
 const time=options.clock ?? clock(),dir=join(options.stateDir,'weather-cache');
 let pending:Promise<any>|undefined;
 async function load() {
  const day=localDate(time.now()),file=join(dir,day+'-fahrenheit.json');
  const existing=await cached(file);if(existing)return existing;
  const url=new URL('https://api.open-meteo.com/v1/forecast');
  for(const [k,v] of Object.entries({latitude:'34.0522',longitude:'-118.2437',timezone:'America/Los_Angeles',temperature_unit:'fahrenheit',forecast_days:'7',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code'}))url.searchParams.set(k,v);
  const data=await boundedJson(url.href,{},options.fetch),d=data.daily;
  if(!d||!Array.isArray(d.time)||d.time.length<7||!['temperature_2m_max','temperature_2m_min','precipitation_probability_max','weather_code'].every(k=>Array.isArray(d[k])&&d[k].length===d.time.length))throw new Error('Invalid forecast');
  const forecast=d.time.slice(0,7).map((date:string,i:number)=>{
   const high=d.temperature_2m_max[i],low=d.temperature_2m_min[i],precipitation=d.precipitation_probability_max[i],code=d.weather_code[i];
   if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||![high,low,precipitation].every(v=>typeof v==='number'&&Number.isFinite(v))||high<low||precipitation<0||precipitation>100)throw new Error('Invalid forecast');
   return {date,high,low,precipitation_chance:precipitation,condition:condition(code)};
  });
  const result={location:'Los Angeles',temperature_unit:'F',source:'Open-Meteo',license:'CC BY 4.0',forecast};
  await saveCache(dir,file,result);return result;
 }
 return {async forecast(days:number) {
  if(!Number.isInteger(days)||days<1||days>7)throw new Error('Days must be 1-7');
  if(!pending)pending=load().finally(()=>{pending=undefined;});
  const data=await pending;return {...data,forecast:data.forecast.slice(0,days)};
 }};
}
