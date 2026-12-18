import test from 'node:test';
import assert from 'node:assert/strict';
import {observeOAuth} from './oauth-recovery-driver.mjs';
test('A-BE06: invalid and cancelled OAuth browser responses recover safely without issuing a session', {timeout:90000}, async()=>{
  const result=await observeOAuth(); assert.ok(Object.values(result).every(Boolean), JSON.stringify(result));
});

// Supplemental controller tests inject provider outcomes; no live Discord is called.
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const require=createRequire(import.meta.url);
require('reflect-metadata');
const {AuthController}=require('../../api/dist/auth.controller.js');
const {UnauthorizedException,ForbiddenException,BadGatewayException,ServiceUnavailableException}=require('@nestjs/common');
function responseRecorder(){
  const headers=new Map([['X-Request-Id',randomUUID()]]);let location;
  return {headers,get location(){return location;},getHeader(k){return headers.get(k);},setHeader(k,v){headers.set(k,v);},redirect(v){location=v;}};
}

test('OAuth failure controller emits only fixed reason codes, clears only callback state, never forwards external values',async()=>{
  for(const [error,configured,query,reason] of [
    [new UnauthorizedException('raw state'),true,{},'invalid'],
    [new UnauthorizedException('raw cancellation'),true,{error:'access_denied'},'cancelled'],
    [new ForbiddenException('raw external user'),true,{},'denied'],
    [new BadGatewayException('raw provider secret'),true,{},'provider'],
    [new ServiceUnavailableException('raw configuration'),false,{},'unavailable'],
    [new Error('raw database secret'),true,{},'failed'],
  ]){
    const auth={configured,async start(){throw error;},async complete(){throw error;},clearOAuthCookie(){return 'eternalia_oauth_state=; Path=/api/auth/discord/callback; Max-Age=0';}};
    const c=new AuthController(auth),r=responseRecorder();
    await c.callback({headers:{cookie:'eternalia_author=existing'},query:{...query,error_description:'raw external value',redirect_uri:'https://example.invalid'}},r);
    assert.equal(r.location,'/login?failure='+reason);
    assert.match(r.headers.get('Set-Cookie'),/^eternalia_oauth_state=;/);
    assert.ok(!r.headers.get('Set-Cookie').includes('eternalia_author'));
    assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal(r.headers.get('Referrer-Policy'),'no-referrer');
    if(reason!=='cancelled'){
      const start=responseRecorder(); await c.login(start);assert.equal(start.location,'/login?failure='+reason);assert.equal(start.headers.has('Set-Cookie'),false);
    }
  }
});

test('OAuth failed callback retains a genuine existing test author session and fixed safe UI reasons', {timeout:90000}, async()=>{
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const context=await browser.newContext({locale:'ja-JP'});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await context.newPage();
    const initial=await context.request.get(base+'/api/auth/me');assert.equal((await initial.json()).authenticated,true);
    const result=await context.request.get(base+'/api/auth/discord/callback?state=invalid&code=invalid',{maxRedirects:0});
    assert.equal(result.status(),302);assert.equal(result.headers().location,'/login?failure=invalid');
    assert.match(result.headers()['cache-control'],/no-store/i);assert.match(result.headers()['referrer-policy'],/no-referrer/i);
    assert.ok(!result.headers()['set-cookie']?.includes('eternalia_author='));
    const after=await context.request.get(base+'/api/auth/me');assert.equal((await after.json()).authenticated,true);
    await page.goto(base+result.headers().location);assert.ok(await page.getByRole('link',{name:'管理ホーム',exact:true}).count()>=1);
    await context.clearCookies();
    for(const [reason,message] of [['denied','作者として許可されたアカウントではありません。'],['provider','Discordから認証情報を取得できませんでした。'],['unavailable','現在、作者ログインを利用できません。'],['unknown-raw-value','ログインを完了できませんでした。']]){
      await page.goto(base+'/login?failure='+reason);const alert=await page.getByRole('alert').innerText();assert.equal(alert,message);assert.ok(!alert.includes('unknown-raw-value'));
    }
  }finally{await browser.close();}
});
