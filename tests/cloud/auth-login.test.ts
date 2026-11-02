import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authorizationUrl } from '../../deploy/local/auth-login.ts';

test('login helper opens only the official OAuth flow with the expected local callback', () => {
  const url = new URL('https://auth.openai.com/oauth/authorize');
  for (const [key, value] of Object.entries({ response_type: 'code', state: 'synthetic-state', code_challenge: 'synthetic-challenge', redirect_uri: 'http://127.0.0.1:1455/auth/callback' })) url.searchParams.set(key, value);
  assert.equal(authorizationUrl(`Open: ${url.href}\n`), url.href);
  assert.equal(authorizationUrl(url.href.replace('auth.openai.com', 'other.example')), undefined);
  url.searchParams.set('redirect_uri', 'https://other.example/callback');
  assert.equal(authorizationUrl(url.href), undefined);
  assert.equal(authorizationUrl('https://auth.openai.com/oauth/authorize?response_type=code'), undefined);
});
