import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayRange,scheduleView } from '../../pipeline/src/views.ts';
const event=(id:string,start:string,end:string,extra:any={})=>({id,start,end,title:id,description:'',...extra});
test('local calendar boundaries handle both DST transitions without assuming a 24-hour day',()=>{
 const fall=dayRange('2026-11-01T18:00:00Z'),spring=dayRange('2026-03-08T18:00:00Z');
 assert.equal((Date.parse(fall.until)-Date.parse(fall.since))/3600000,25);
 assert.equal((Date.parse(spring.until)-Date.parse(spring.since))/3600000,23);
 assert.equal(dayRange('2026-11-02T02:00:00Z').date,'2026-11-01');
 assert.equal(scheduleView([],fall.since,fall.until).free_blocks.length,0);
});
test('shared schedule clips work hours, merges conflicts, ignores transparent blocks and selects prep before its target',()=>{
 const bounds=dayRange('2026-11-02T18:00:00Z');
 const result=scheduleView([event('a','2026-11-02T18:00:00Z','2026-11-02T20:00:00Z'),event('b','2026-11-02T19:00:00Z','2026-11-02T21:00:00Z'),event('free','2026-11-02T22:00:00Z','2026-11-02T23:00:00Z',{transparent:true})],bounds.since,bounds.until,[{at:'2026-11-02T19:00:00Z',description:'Interview'}]);
 assert.deepEqual(result.conflict_ids,['a','b']);
 assert.deepEqual(result.largest_free_block,{start:'2026-11-02T21:00:00.000Z',end:'2026-11-03T02:00:00.000Z'});
 assert.deepEqual(result.prep_window,{start:'2026-11-02T17:00:00.000Z',end:'2026-11-02T18:00:00.000Z'});
 const blocked=scheduleView([event('all-day',bounds.since,bounds.until,{allDay:true})],bounds.since,bounds.until);assert.equal(blocked.largest_free_block,null);
});
