import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

// Real HTTP/DB, only the external Discord provider is replaced. Never run on production.
export async function observeAuthAttemptAudit() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.ok(process.env.DATABASE_URL);
  const marker = 'private-' + randomUUID();
  const expected = [], secrets = [marker, '123456789012345678', '987654321098765432', 'private-provider-error'];
  let logs = '';
  async function withApi(configured, run) {
    const socket = createServer(); socket.listen(0, '127.0.0.1'); await once(socket,'listening');
    const port = socket.address().port; await new Promise((resolve,reject)=>socket.close(e=>e?reject(e):resolve()));
    const origin = `http://127.0.0.1:${port}`;
    const child = spawn(process.execPath,['apps/api/http-acceptance/fixtures/auth-audit-api.mjs'],{
      env:{...process.env,NODE_ENV:'test',API_PORT:String(port),APP_ORIGIN:origin,DISCORD_CLIENT_ID:configured?'audit-client':'',DISCORD_CLIENT_SECRET:marker,DISCORD_AUTHOR_USER_ID:'123456789012345678',NO_COLOR:'1'},
      stdio:['ignore','pipe','pipe'],
    });
    const closed = once(child,'close');
    child.stdout.on('data',b=>{logs+=b.toString();}); child.stderr.on('data',b=>{logs+=b.toString();});
    try {
      let ready=false;
      for(let i=0;i<100;i++){
        if(child.exitCode!==null)break;
        try{if((await fetch(origin+'/api/health',{signal:AbortSignal.timeout(500)})).ok){ready=true;break;}}catch{}
        await delay(100);
      }
      assert.ok(ready,'isolated API did not start');
      await run(origin);
    } finally { child.kill(); await closed; }
  }
  async function request(origin,path,cookie,reason,stage='callback') {
    const before=Date.now();const r=await fetch(origin+path,{redirect:'manual',headers:{'X-Request-Id':marker,...(cookie?{Cookie:cookie}:{})}});
    const after=Date.now();assert.equal(r.status,302);const id=r.headers.get('x-request-id');assert.match(id,/^[a-f0-9-]{36}$/);assert.notEqual(id,marker);
    if(reason){assert.equal(r.headers.get('location'),reason==='success'?origin+'/admin':'/login?failure='+reason);expected.push({stage,reason,id,before,after});}
    return r;
  }
  await withApi(true,async origin=>{
    async function begin(){const r=await request(origin,'/api/auth/discord');const state=new URL(r.headers.get('location')).searchParams.get('state');assert.match(state,/^[a-f0-9]{64}$/);secrets.push(state);return {state,cookie:'eternalia_oauth_state='+state};}
    async function complete(reason){const {state,cookie}=await begin();const code=marker+'-'+reason;const path='/api/auth/discord/callback?state='+state+'&code='+code;
      const r=await request(origin,path,cookie,reason);
      return {r,path,cookie};}
    const {r,path,cookie}=await complete('success');
    const session=r.headers.getSetCookie().find(v=>v.startsWith('eternalia_author=')).split(';')[0];secrets.push(session.split('=')[1]);
    assert.equal((await (await fetch(origin+'/api/auth/me',{headers:{Cookie:session}})).json()).authenticated,true);
    await request(origin,path,cookie,'invalid');
    assert.equal((await (await fetch(origin+'/api/auth/me',{headers:{Cookie:session}})).json()).authenticated,true);
    const cancelled=await begin();await request(origin,'/api/auth/discord/callback?state='+cancelled.state+'&error=access_denied&error_description='+marker,cancelled.cookie,'cancelled');
    await complete('denied');await complete('provider');
  });
  await withApi(false,async origin=>{
    await request(origin,'/api/auth/discord',undefined,'unavailable','start');
    await request(origin,'/api/auth/discord/callback?code='+marker,undefined,'unavailable');
  });
  const records=logs.split(/\r?\n/).flatMap(line=>{const pos=line.indexOf('{"event":"auth.attempt"');return pos<0?[]:[JSON.parse(line.slice(pos))];});
  const correlated=records.length===expected.length&&records.every((r,i)=>{
    const e=expected[i];const t=Date.parse(r.at);return r.requestId===e.id&&r.stage===e.stage&&r.reason===e.reason&&r.outcome===(e.reason==='success'?'success':'failure')&&t>=e.before-1000&&t<=e.after+1000&&Object.keys(r).sort().join(',')==='at,event,outcome,reason,requestId,stage';
  });
  const result={'出力.認証動作維持':true,'出力.記録件数':records.length,'出力.相関と最小記録':correlated,'出力.秘密値非記録':secrets.every(s=>!logs.includes(s))};
  console.log('auth audit observed '+JSON.stringify(result));return result;
}
