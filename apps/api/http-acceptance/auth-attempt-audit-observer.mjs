import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const start = '/api/auth/discord';
const callback = start + '/callback';
const sessionName = 'eternalia_author=';
const stateName = 'eternalia_oauth_state=';

// Use a real Nest process and a disposable database. Only Discord is replaced.
export async function observeAuthAttempt(scenario) {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.ok(process.env.DATABASE_URL);
  const configured = !['未設定開始', '未設定'].includes(scenario);
  // Force real SQL writes to fail only in this child, without changing the
  // database, role or other requests' connections.
  const db = new URL(process.env.DATABASE_URL);
  if (scenario === '開始時障害' || scenario === '完了時障害') {
    db.searchParams.set('options', '-c default_transaction_read_only=on');
  }
  const marker = 'private-' + randomUUID();
  const secrets = [marker, '123456789012345678', '987654321098765432', 'private-provider-error',
    Buffer.from('audit-client:' + marker).toString('base64')];
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise((resolve, reject) => socket.close(e => e ? reject(e) : resolve()));
  const origin = 'http://127.0.0.1:' + port;
  const child = spawn(process.execPath, ['apps/api/http-acceptance/fixtures/auth-audit-api.mjs'], {
    env: { ...process.env, DATABASE_URL: db.href, NODE_ENV: 'test', API_PORT: String(port), APP_ORIGIN: origin,
      DISCORD_CLIENT_ID: configured ? 'audit-client' : '', DISCORD_CLIENT_SECRET: marker,
      DISCORD_AUTHOR_USER_ID: '123456789012345678', NO_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const closed = once(child, 'close');
  let stdout = '', stderr = '';
  child.stdout.setEncoding('utf8').on('data', data => { stdout += data; });
  child.stderr.setEncoding('utf8').on('data', data => { stderr += data; });

  const requests = new Map();
  async function request(path, cookie) {
    const before = Date.now();
    const r = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(10000),
      headers: { 'X-Request-Id': marker, ...(cookie ? { Cookie: cookie } : {}) } });
    const after = Date.now();
    assert.equal(r.status, 302);
    const id = r.headers.get('x-request-id');
    assert.match(id, /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/);
    assert.ok(!requests.has(id), 'server reused the correlation ID');
    const location = r.headers.get('location');
    const cookies = r.headers.getSetCookie();
    const sessions = cookies.filter(c => c.startsWith(sessionName));
    assert.ok(sessions.length <= 1);
    const session = sessions[0]?.split(';')[0];
    if (session) secrets.push(session.slice(sessionName.length));
    let destination, stateCookie;
    if (location === origin + '/admin') {
      destination = '管理画面';
    } else if (location?.startsWith('/login?failure=')) {
      destination = location.slice('/login?failure='.length);
    } else {
      const url = new URL(location);
      assert.equal(url.origin + url.pathname, 'https://discord.com/oauth2/authorize');
      const state = url.searchParams.get('state');
      assert.match(state, /^[a-f0-9]{64}$/);
      secrets.push(state);
      stateCookie = cookies.find(c => c.startsWith(stateName))?.split(';')[0];
      assert.ok(stateCookie === stateName + state, 'OAuth cookie differs from redirect state');
      destination = 'Discord';
    }
    if (path.startsWith(callback)) {
      assert.ok(cookies.some(c => c.startsWith(stateName + ';') && /Max-Age=0/i.test(c)),
        'callback must expire the attempt cookie');
    }
    const response = { before, after, destination, session, stateCookie, records: [] };
    requests.set(id, response);
    return response;
  }
  async function verifySession(session) {
    assert.ok(session, 'missing author session');
    const me = await fetch(origin + '/api/auth/me', { headers: { Cookie: session }, signal: AbortSignal.timeout(5000) });
    assert.equal((await me.json()).authenticated, true);
  }
  async function exercise() {
    if (scenario === '未設定') return request(callback + '?code=' + marker);
    if (scenario === '完了時障害') {
      // Matching state/cookie reach the redemption query, which must fail
      // before a missing state could be classified as an invalid callback.
      const state = randomUUID().replaceAll('-', '') + randomUUID().replaceAll('-', '');
      secrets.push(state);
      return request(callback + '?state=' + state + '&code=' + marker, stateName + state);
    }
    const begin = await request(start);
    if (['設定済開始', '未設定開始', '開始時障害'].includes(scenario)) return begin;
    assert.ok(begin.stateCookie && !begin.session);
    const state = begin.stateCookie.slice(stateName.length);
    const suffix = { 本人: 'success', 使用済み: 'success', 別人: 'denied', 提供元障害: 'provider' }[scenario];
    assert.ok(suffix || scenario === '取消', 'unknown callback scenario');
    const query = suffix ? '&code=' + marker + '-' + suffix : '&error=access_denied&error_description=' + marker;
    const path = callback + '?state=' + state + query;
    const first = await request(path, begin.stateCookie);
    if (scenario === '本人' || scenario === '使用済み') await verifySession(first.session);
    if (scenario !== '使用済み') return first;
    assert.equal(first.destination, '管理画面');
    const replay = await request(path, begin.stateCookie);
    await verifySession(first.session);
    return replay;
  }

  let selected;
  try {
    let ready = false;
    for (let i = 0; i < 100 && child.exitCode === null; i++) {
      try {
        ready = (await fetch(origin + '/api/health', { signal: AbortSignal.timeout(500) })).ok;
      } catch { /* Nest may still be binding its port. */ }
      if (ready) break;
      await delay(100);
    }
    assert.ok(ready, 'isolated API did not start');
    selected = await exercise();
  } finally {
    child.kill();
    await closed;
  }

  assert.ok(secrets.every(s => !stdout.includes(s) && !stderr.includes(s)), 'credential or identity appeared in logs');
  assert.ok(!stderr.includes('auth.attempt'), 'attempt record went to stderr');
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.includes('auth.attempt')) continue;
    const record = JSON.parse(line);
    assert.equal(record.event, 'auth.attempt');
    assert.deepEqual(Object.keys(record).sort(), ['at', 'event', 'outcome', 'reason', 'requestId', 'stage']);
    const owner = requests.get(record.requestId);
    assert.ok(owner, 'record without a matching server request ID');
    const time = Date.parse(record.at);
    assert.ok(time >= owner.before - 1000 && time <= owner.after + 1000, 'event outside request interval');
    for (const field of ['stage', 'outcome', 'reason']) assert.match(record[field], /^[a-z]+$/);
    owner.records.push([record.stage, record.outcome, record.reason].join('/'));
  }
  // Preparation requests also have to respect the recording policy.
  for (const r of requests.values()) {
    if (r !== selected) assert.deepEqual(r.records, r.stateCookie ? [] : ['callback/success/success']);
  }
  return { destination: selected.destination, issued: Boolean(selected.session), records: selected.records };
}
