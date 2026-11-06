import { Type } from 'typebox';
import { Check } from 'typebox/value';

const object=(fields:Record<string,any>)=>Type.Object(fields,{additionalProperties:false});
const probability=Type.Number({minimum:0,maximum:1});
const count=Type.Integer({minimum:0});
const bin=object({count:Type.Integer({minimum:1}),meanConfidence:probability,accuracy:probability});
export const qualificationSchema=object({
  v:Type.Literal(1),kind:Type.Literal('jev_qualification'),split:Type.Literal('test'),scored_at:Type.String(),corpus_sha256:Type.String({pattern:'^[a-f0-9]{64}$'}),
  threshold:probability,threshold_frozen:Type.Literal(true),
  counts:object({job:count,not_job:count,rejection:count,offer:count,invite:count,deadline:count}),
  label_accuracy:probability,stage_accuracy:probability,
  recall:object({rejection:probability,offer:probability,invite:probability}),
  corpus_integrity:object({method:Type.Literal('normalized-body-long-sentence-v1'),corpus_sha256:Type.String({pattern:'^[a-f0-9]{64}$'}),development_rows:Type.Integer({minimum:1}),test_rows:Type.Integer({minimum:1}),overlapping_family_count:Type.Literal(0)}),
  calibration:object({split:Type.Literal('dev'),target:Type.Literal('raw_label_and_stage'),bins:Type.Array(bin,{minItems:1})}),
});
export function calibrate(rows:{confidence:number;correct:boolean}[],binCount=10) {
  if(!Number.isInteger(binCount)||binCount<1||binCount>100||!rows.length||rows.some(row=>!Number.isFinite(row.confidence)||row.confidence<0||row.confidence>1||typeof row.correct!=='boolean'))throw new Error('Invalid calibration samples');
  const buckets=Array.from({length:binCount},()=>[] as typeof rows);
  for(const row of rows)buckets[Math.min(binCount-1,Math.floor(row.confidence*binCount))].push(row);
  return buckets.filter(bucket=>bucket.length).map(bucket=>({count:bucket.length,meanConfidence:bucket.reduce((sum,row)=>sum+row.confidence,0)/bucket.length,accuracy:bucket.filter(row=>row.correct).length/bucket.length}));
}
export function assessJevQualification(report:unknown):{qualified:boolean;mode:'probability'|'structural';reason:string} {
  if(!Check(qualificationSchema,report))return {qualified:false,mode:'structural',reason:'missing_or_invalid_evidence'};
  const value=report as any;
  if(!Number.isFinite(Date.parse(value.scored_at)))return {qualified:false,mode:'structural',reason:'invalid_scoring_time'};
  if(value.corpus_integrity.corpus_sha256!==value.corpus_sha256||value.corpus_integrity.test_rows<value.counts.job+value.counts.not_job)return {qualified:false,mode:'structural',reason:'corpus_isolation'};
  if(Object.values(value.counts).some((n:any)=>n<50))return {qualified:false,mode:'structural',reason:'corpus_minimum'};
  if(value.label_accuracy<0.9||Object.values(value.recall).some((n:any)=>n<0.95))return {qualified:false,mode:'structural',reason:'classification_bar'};
  const structural=value.calibration.bins.some((row:any)=>row.meanConfidence-row.accuracy>0.1000000001);
  return {qualified:true,mode:structural?'structural':'probability',reason:structural?'miscalibrated':'qualified'};
}
export function jevPolicy(settings:{gatePassed:boolean;threshold:number},report?:unknown) {
  const gate=assessJevQualification(report);
  const thresholdMatches=!!report&&(report as any).threshold===settings.threshold;
  return {primary:settings.gatePassed&&gate.qualified&&thresholdMatches?'jev' as const:'nim' as const,threshold:settings.threshold,mode:gate.mode,reason:!settings.gatePassed?'gate_closed':!gate.qualified?gate.reason:!thresholdMatches?'threshold_not_frozen':'qualified'};
}
