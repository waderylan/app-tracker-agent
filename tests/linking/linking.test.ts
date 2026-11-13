import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailId } from '../../pipeline/src/core/ids.ts';
import { linkMail, duplicateMail, senderCompany, similarRole, bodyHash } from '../../pipeline/src/core/linking.ts';
const mail={id:'gmail-2',messageId:'<second@example>',threadId:'thread-a',from:'Fable Talent <fable@ats.example>',subject:'Re: Application update',receivedAt:'2026-11-02T12:00:00Z',body:'synthetic'};
const records=[{id:'r000001',company:'Fable',role:'AI Engineer',since:'2026-10-01T00:00:00Z'},{id:'r000002',company:'Fable',role:'Software Engineer'}];
const messages=[{emailId:emailId('first@example'),recordId:'r000001',messageId:'<first@example>',threadId:'thread-x',subject:'Application update',label:'rejection',bodyHash:bodyHash(mail.body),receivedAt:'2026-11-01T12:00:00Z'}];
test('header > thread > company/role and two roles stay separate',()=>{
 assert.equal(linkMail({...mail,inReplyTo:'<first@example>'},'Fable','Software Engineer',messages,records)!.by,'header');
 assert.equal(linkMail({...mail,inReplyTo:'<untracked@example> <first@example>'},'Other','Other',messages,records)!.by,'header');
 assert.equal(linkMail({...mail,threadId:'thread-x'},'Other','Other',messages,records)!.by,'thread');
 assert.equal(linkMail(mail,'Fable Inc.','AI Engineer',messages,records)!.recordId,'r000001');
 assert.equal(linkMail(mail,'Fable','Software Engineer',messages,records)!.recordId,'r000002');
 assert.equal(linkMail(mail,'Other','AI Engineer',messages,records),null);
 assert.equal(linkMail(mail,'Unknown','AI Engineer',messages,[{id:'r000003',company:'Unknown',role:'AI Engineer'}]),null);
 assert.equal(linkMail({...mail,receivedAt:'2026-09-01T00:00:00Z'},'Fable','AI Engineer',messages,records),null);
 assert.equal(similarRole('Senior Engineer','Junior Engineer'),false);
 assert.equal(linkMail(mail,'Fable','AI Engineer',messages,[records[0],{...records[0],id:'r000003'}]),null);
});
test('ATS organization keys isolate tenants and display names',()=>{
 assert.equal(senderCompany(mail.from,['ats.example']),'Fable');
 assert.equal(senderCompany('noreply@fable.ats.example',['ats.example']),'fable');
 assert.equal(senderCompany('noreply@ats.example',['ats.example']),'');
 assert.notEqual(senderCompany('Other Talent <other@ats.example>',['ats.example']),senderCompany(mail.from,['ats.example']));
});
test('semantic duplicate window is inclusive and never spans unrelated threads or labels',()=>{
 assert.equal(duplicateMail({...mail,threadId:'thread-x'},'rejection',messages),messages[0].emailId);
 assert.equal(duplicateMail({...mail,threadId:'thread-x',receivedAt:'2026-11-02T12:00:01Z'},'rejection',messages),null);
 assert.equal(duplicateMail(mail,'rejection',messages),null);
 assert.equal(duplicateMail({...mail,threadId:'thread-x'},'offer',messages),null);
});

test('distinct bodies in one thread survive; missing legacy hashes cannot establish duplication',()=>{
 const same={...mail,threadId:'thread-x'};
 assert.equal(duplicateMail({...same,body:'different legitimate update'},'rejection',messages),null);
 assert.equal(duplicateMail(same,'rejection',messages.map(({bodyHash,...row})=>row)),null);
 assert.equal(duplicateMail({...same,body:'synthetic\r\n'},'rejection',messages),messages[0].emailId);
});
