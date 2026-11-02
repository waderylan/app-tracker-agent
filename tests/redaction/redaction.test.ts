import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redact, redactMail, restore, assertNoTokens, isRedacted } from '../../pipeline/src/core/redaction.ts';
import { fixtureMail } from '../fixtures/phase2/models.ts';
const source='0123456789abcdef';
test('regex redaction covers compensation, contacts and URL overlaps in appearance order', () => {
  const text='William at Fable: $120k\u2013$150k per year, USD 42.50 per hour, \u20ac70,000, 150k. Call +1 (213) 555-0100 ext 2 or 555-0100. Email jobs@fable.example; https://fable.example/u?email=jobs@fable.example. Date 2026-11-02.';
  const result=redact(source,text);
  for (const privateValue of ['$120k','USD 42.50','\u20ac70,000','150k','555-0100','jobs@fable.example','https://fable']) assert.ok(!result.text.includes(privateValue));
  assert.match(result.text,/William at Fable/);
  assert.match(result.text,/2026-11-02/);
  assert.match(result.text,/\[AMOUNT_1\].*\[AMOUNT_4\].*\[PHONE_1\].*\[PHONE_2\].*\[EMAIL_1\].*\[URL_1\]/);
  assert.equal(restore(result.text,source,result),text);
  assert.equal(redact(source,text).text,result.text);
  assert.equal(redact(source,'Pay 100,000 USD to 120,000 USD per year').tokens.size,1);
});
test('maps stay in memory and restoration rejects wrong sources and unknown tokens', () => {
  const a=redact(source,'jobs@fable.example');
  const b=redact('fedcba9876543210','other@fiction.example');
  assert.throws(()=>restore(a.text,source,b),/source mismatch/);
  assert.throws(()=>restore('[EMAIL_2]',source,a),/Unresolved/);
  assert.throws(()=>restore('[EMAIL_bad]',source,a),/Unresolved/);
  assert.throws(()=>restore('[EMAIL_1',source,a),/Unresolved/);
  assert.throws(()=>assertNoTokens('[URL_99]'),/Unresolved/);
  assertNoTokens('Best, William');
  assert.equal(isRedacted({...a}),false);
  assert.equal(JSON.stringify(a).includes('jobs@'),false);
});
test('canonical mail maps survive refetch and compact phone/hourly amounts redact',()=>{
 const first=redactMail(fixtureMail),refetched=redactMail(structuredClone(fixtureMail));
 assert.equal(first.text,refetched.text);assert.equal(restore('[EMAIL_1]',first.sourceEmailId,refetched),'fable@ats.example');
 const sample=redact(source,'Call +12135550100 or (213)5550100 or 2135550100. Rate 45 per hour, 55/hr and 120000 per year.');
 assert.equal(sample.tokens.size,6);assert.ok(!/5550100|per hour|55\/hr|120000/.test(sample.text));
});
