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
const $fetch=(...args)=>window.api(...args);`;
const entry=`import {createApp,h,ref} from 'vue';
import Reference from '~/components/AuthorReferencePanel.vue';
window.mountReference=f=>{
 const selected=ref(f.selected),text=ref('unsaved manuscript');window.requests=[];window.releases=[];
 window.select=id=>selected.value=id;
 window.api=async(path,options)=>{
  const call=window.requests.push({path,method:options?.method??'GET'});
  if(f.condition==='取得失敗と再試行'&&call===1)throw Error('read failure');
  if(f.condition==='所属変更時の古い応答除外'&&call===1)return await new Promise(resolve=>window.releases.push(()=>resolve(f.aMemos)));
  if(path.endsWith('/'+f.a+'/memos'))return f.aMemos;
  if(path.endsWith('/'+f.b+'/memos'))return f.bMemos;
  throw Error('unexpected path '+path);
 };
 const root=createApp({setup(){return ()=>h('main',[h('textarea',{id:'original',value:text.value,onInput:e=>text.value=e.target.value}),h(Reference,{selectedId:selected.value,nodes:f.nodes})])}});
 const empty={setup(){return ()=>null;}};root.component('WordMeaningsReader',empty);root.component('LanguageStructureReader',empty);root.mount('#root');
};`;
let cached;
async function bundle(){if(cached)return cached;const r=await build({stdin:{contents:entry,resolveDir:app,loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'reference-sfc',setup(b){b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);return {contents:globals+'\n'+compileScript(descriptor,{id:a.path,inlineTemplate:true}).content,loader:'ts',resolveDir:resolve(a.path,'..')};});}}]});return cached=r.outputFiles[0].text;}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
function fixture(condition){const [a,b,chapter,tip,otherTip,ma,mb]=Array.from({length:7},(_,i)=>uid(i+1));const node=(id,kind,parentId,title)=>({id,kind,parentId,order:0,draft:{title,body:'',details:{}},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});const memo=(id,seriesId,title,body)=>({id,seriesId,title,body,tags:[],revision:1,createdAt:'2026-12-04T00:00:00Z',updatedAt:'2026-12-04T00:00:00Z'});const own=memo(ma,a,'own memo','unique body'),foreign=memo(mb,b,'foreign memo','unique body');return {condition,a,b,selected:chapter,chapter,otherTip,nodes:[node(a,'series',null,'A'),node(b,'series',null,'B'),node(chapter,'chapter',a,'Chapter'),node(tip,'tip',a,'Own setting'),node(otherTip,'tip',b,'Other setting')],aMemos:condition==='他系列の除外'?[own,foreign]:[own],bMemos:[foreign]};}
export async function observeReferences(condition){const f=fixture(condition),browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});try{const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.setContent('<div id="root"></div>');await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountReference(f),f);const panel=page.locator('.author-reference'),original=page.locator('#original');await original.fill('unsaved altered');const filter=panel.locator('select'),search=panel.locator('input[type=search]');await filter.waitFor();let display=false;const hasMemo=await filter.locator('option[value=memo]').count()===1;if(hasMemo){
 if(condition==='所属変更時の古い応答除外'){await page.waitForFunction(()=>window.releases.length===1);await page.evaluate(id=>window.select(id),f.otherTip);await panel.getByRole('button',{name:/foreign memo/}).waitFor();await page.evaluate(()=>window.releases[0]());await page.waitForTimeout(80);display=await panel.getByRole('button',{name:/foreign memo/}).count()===1&&await panel.getByRole('button',{name:/own memo/}).count()===0;}
 else if(condition==='取得失敗と再試行'){const error=panel.getByRole('alert');await error.waitFor();const retry=error.getByRole('button',{name:'retry'});if(await retry.count()){await retry.click();await panel.getByRole('button',{name:/own memo/}).waitFor();display=await error.count()===0;}}
 else{await filter.selectOption('memo');await search.fill('unique body');const button=panel.getByRole('button',{name:/own memo/});await button.waitFor();await button.click();const body=await panel.locator('.reference-detail').innerText();display=body.includes('unique body')&&body.includes('own memo')&&body.includes('readerRefPrivateMemo')&&await panel.getByRole('button',{name:/foreign memo/}).count()===0;if(condition==='私的メモ参照'){await filter.selectOption('all');await search.fill('Own setting');display=display&&await panel.getByRole('button',{name:/Own setting/}).count()===1;}}
 }
 const requests=await page.evaluate(()=>window.requests);const expected=condition==='所属変更時の古い応答除外'?[f.a,f.b]:condition==='取得失敗と再試行'?[f.a,f.a]:[f.a];const unchanged=await original.inputValue()==='unsaved altered'&&requests.length===expected.length&&requests.every((x,i)=>x.method==='GET'&&x.path==='/api/admin/series/'+expected[i]+'/memos');assert.deepEqual(errors,[]);return {'出力.資料表示一致':display,'出力.読取と入力保持':unchanged};}finally{await browser.close();}}
