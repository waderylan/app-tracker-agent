import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createWeatherClient } from '../../pipeline/src/adapters/weather.ts';
import { localDate } from '../../pipeline/src/core/clock.ts';
import { fixture } from './fixture.ts';
import { createService } from '../../plugin/service.ts';
export function forecastData() {
 return {daily:{time:Array.from({length:7},(_,i)=>'2026-11-'+String(i+2).padStart(2,'0')),temperature_2m_max:Array(7).fill(72),temperature_2m_min:Array(7).fill(54),precipitation_probability_max:Array(7).fill(10),weather_code:Array(7).fill(0)}};
}
test('shared LA forecast validates days, response and day cache; failures recover without fabricated weather',async()=>{
 const f=await fixture();try{
  const cacheDir=join(f.config.paths.stateDir,'weather-cache');await mkdir(cacheDir,{recursive:true});
  await writeFile(join(cacheDir,localDate(f.time.now())+'.json'),JSON.stringify({temperature_unit:'C',forecast:[{high:22,low:12}]}));
  let calls=0;const urls:string[]=[];const transport:any=async(url:string)=>{calls++;urls.push(url);return new Response(JSON.stringify(forecastData()));};
  const opts={stateDir:f.config.paths.stateDir,clock:f.time,fetch:transport},weather=createWeatherClient(opts);
  const service=createService({...f.options,weather});
  await assert.rejects(service.tool('weather_forecast',{days:0}));
  const [one,seven]=await Promise.all([service.tool('weather_forecast',{days:1}),service.tool('weather_forecast',{days:7})]);
  assert.equal(one.forecast.length,1);assert.equal(seven.forecast.length,7);assert.equal(calls,1);
  assert.equal(new URL(urls[0]).searchParams.get('temperature_unit'),'fahrenheit');
  assert.equal(one.temperature_unit,'F');assert.equal(one.forecast[0].high,72);assert.equal(one.forecast[0].low,54);
  assert.match(urls[0],/latitude=34.0522/);assert.match(urls[0],/America%2FLos_Angeles/);
  await createWeatherClient(opts).forecast(2);assert.equal(calls,1);
  f.time.value=new Date('2026-11-03T18:00:00Z');await weather.forecast(1);assert.equal(calls,2);
  f.time.value=new Date('2026-11-04T18:00:00Z');
  const broken=createWeatherClient({...opts,fetch:(async()=>new Response(JSON.stringify({daily:{}}))) as any});
  await assert.rejects(broken.forecast(1));await weather.forecast(1);assert.equal(calls,3);
 }finally{await f.close();}
});
