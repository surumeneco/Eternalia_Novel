// Test-only provider fixture. No production imports of this file.
import assert from 'node:assert/strict';
assert.equal(process.env.NODE_ENV, 'test');
assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
assert.match(process.env.APP_ORIGIN ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
globalThis.fetch = async (input, options) => {
  const url = String(input);
  if (url === 'https://discord.com/api/oauth2/token') {
    const code = options.body.get('code');
    if (code.endsWith('-provider')) return new Response('private-provider-error', {status: 503});
    return Response.json({access_token: code + '-token'});
  }
  if (url === 'https://discord.com/api/users/@me') {
    return Response.json({id: options.headers.Authorization.includes('-denied-') ? '987654321098765432' : '123456789012345678'});
  }
  throw new Error("Unexpected outbound network request in test fixture");
};
await import('../../dist/main.js');
