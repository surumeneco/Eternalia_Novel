/** Real Vue SFC + Chromium; transport fixtures are explicit, not DB evidence. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {parse,compileScript} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app');
const globals=`import {ref,computed,watch,onMounted,onBeforeUnmount} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const $fetch=async(path,options)=>{const url=new URL(path,location.origin);for(const [key,value] of Object.entries(options?.query??{}))url.searchParams.set(key,String(value));const result=await fetch(url,{method:options?.method??'GET',credentials:'same-origin'});if(!result.ok)throw Error('HTTP '+result.status);return result.json();};`;
const entry=`import {createApp,h,ref} from 'vue';
import Reference from '~/components/AuthorReferencePanel.vue';
window.mountReference=f=>{
 const series=ref(f.seriesA),selected=ref(f.chapter),text=ref('unsaved manuscript');
 window.select=()=>{series.value=f.seriesB;selected.value=f.languageB};
 const root=createApp({setup(){return ()=>h('main',[h('textarea',{id:'original',value:text.value,onInput:e=>text.value=e.target.value}),h(Reference,{seriesId:series.value,selectedId:selected.value})])}});
 const empty={setup(){return ()=>null;}};root.component('WordMeaningsReader',empty);root.component('LanguageStructureReader',empty);root.mount('#root');
};`;
let cached;
async function bundle(){if(cached)return cached;const r=await build({stdin:{contents:entry,resolveDir:app,loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'reference-sfc',setup(b){b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);return {contents:globals+'\n'+compileScript(descriptor,{id:a.path,inlineTemplate:true}).content,loader:'ts',resolveDir:resolve(a.path,'..')};});}}]});return cached=r.outputFiles[0].text;}
// Real scoped HTTP responses; browser component harness is used only to change
// the series prop without discarding the independent unsaved manuscript.
export async function observeReferences(condition){
 assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');assert.notEqual(process.env.NODE_ENV,'production');
 const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
 const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844}});
  await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  const marker='memo-observer-'+crypto.randomUUID(),body=marker+' body';
  const post=async(series,suffix)=>{const r=await ctx.request.post(base+'/api/admin/series/'+series+'/memos',{headers:{Origin:base},data:{title:marker+'-'+suffix,body,tags:[]}});assert.equal(r.status(),201,await r.text());return r.json()};
  const own=await post(f.seriesA,'own'),foreign=await post(f.seriesB,'foreign');
  const page=await ctx.newPage(),errors=[],requests=[],writes=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')){if(r.method()==='GET')requests.push({path:u.pathname,kind:u.searchParams.get('kind'),q:u.searchParams.get('q'),exclude:u.searchParams.get('excludeId')});else if(!['HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+u.pathname)}});
  const fixtureUrl=base+'/__cat_reference_observer';
  await page.route(fixtureUrl,r=>r.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));
  const a='/api/admin/series/'+f.seriesA+'/references',b='/api/admin/series/'+f.seriesB+'/references';
  let firstMemo=true,held=false,delivered=false,release;
  const releaseGate=new Promise(resolve=>{release=resolve});
  await page.route('**/api/admin/series/*/references**',async route=>{
   const u=new URL(route.request().url());
   if(u.pathname===a&&u.searchParams.get('kind')==='memo'&&firstMemo){
    firstMemo=false;
    if(condition==='取得失敗と再試行')return route.fulfill({status:503,contentType:'application/json',body:'{}'});
    if(condition==='所属変更時の古い応答除外'){
      const response=await route.fetch();assert.equal(response.status(),200);held=true;
      await releaseGate;await route.fulfill({response});delivered=true;return;
    }
   }
   await route.continue();
  });
  try{
   await page.goto(fixtureUrl);await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountReference(f),f);
   const panel=page.locator('.author-reference'),original=page.locator('#original');
   await original.fill('unsaved altered');const filter=panel.locator('select'),search=panel.locator('input[type=search]');
   await filter.waitFor();const ownButton=panel.getByRole('button').filter({hasText:own.title}),foreignButton=panel.getByRole('button').filter({hasText:foreign.title});
   let display=false;
   if(condition==='所属変更時の古い応答除外'){
    for(let i=0;i<100&&!held;i++)await new Promise(r=>setTimeout(r,50));assert.ok(held,'initial same-series response held');
    await page.evaluate(()=>window.select());await foreignButton.waitFor();release();
    for(let i=0;i<100&&!delivered;i++)await new Promise(r=>setTimeout(r,50));assert.ok(delivered,'old response delivered after switch');
    // Allow fetch continuation and reactive render to finish before inspecting.
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    display=await foreignButton.count()===1&&await ownButton.count()===0;
   }else if(condition==='取得失敗と再試行'){
    const error=panel.getByRole('alert').filter({hasText:'memoLoadError'});await error.waitFor();
    await error.getByRole('button',{name:'retry'}).click();await ownButton.waitFor();
    display=await error.count()===0&&await foreignButton.count()===0&&requests.filter(r=>r.path===a&&r.kind==='memo').length===2;
   }else{
    await ownButton.waitFor();await filter.selectOption('memo');await search.fill(body);
    await ownButton.waitFor();await ownButton.click();await panel.locator('.reference-body').getByText(body,{exact:true}).waitFor();
    display=(await panel.locator('.reference-detail').innerText()).includes(own.title)&&
      await panel.getByText('readerRefPrivateMemo',{exact:true}).count()===1&&await foreignButton.count()===0;
    if(condition==='私的メモ参照'){
      await filter.selectOption('all');await search.fill(f.prefix+'-visible-setting');
      await panel.getByRole('button').filter({hasText:f.prefix+'-visible-setting'}).waitFor();
      display=display&&await panel.getByRole('button').filter({hasText:f.prefix+'-visible-setting'}).count()===1;
    }else if(condition==='他系列の除外'){
      const deny=await ctx.request.get(base+a+'/memo/'+foreign.id);assert.equal(deny.status(),200);display=display&&(await deny.json()).entry===null;
    }
   }
   const allowed=requests.length>0&&requests.every(r=>{
      if(r.path.startsWith(a+'/'))return r.path===a+'/memo/'+own.id;
      if(r.path===a)return ['materials','memo'].includes(r.kind)&&r.exclude===f.chapter;
      if(condition==='所属変更時の古い応答除外'&&r.path===b)return ['materials','memo'].includes(r.kind)&&r.exclude===f.languageB;
      return false;
   });
   const unchanged=await original.inputValue()==='unsaved altered'&&writes.length===0&&allowed;
   const result={'出力.資料表示一致':display,'出力.読取と入力保持':unchanged};
   console.log('reference actual',JSON.stringify({condition,result,requests,writes,errors}));assert.deepEqual(errors,[]);return result;
  }finally{release();await page.close()}
 }finally{await browser.close()}
}
