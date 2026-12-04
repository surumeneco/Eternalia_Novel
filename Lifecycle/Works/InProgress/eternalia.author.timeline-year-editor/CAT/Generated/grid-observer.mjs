/** Actual Studio Vue SFC and its year editor. Nuxt autoimports, author API and
 * router are deterministic transport fixtures; no real DB/route conformance
 * claim is made here. The DOM, component handlers and reactive state are real. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {parse,compileScript} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app');
const globals=`import {ref,reactive,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useAppDialog=()=>({confirm:async()=>{window.stats.confirmations++;return false;}});
const useRoute=()=>window.route;
const useState=(key,initial)=>window.states[key]??(window.states[key]=ref(initial()));
const useFetch=async()=>({data:ref({configured:true,authenticated:true}),pending:ref(false),refresh:async()=>{}});
const $fetch=(...args)=>window.api(...args);
const navigateTo=(...args)=>window.navigate(...args);
const onBeforeRouteLeave=fn=>{window.guards.push(fn);};
const onBeforeRouteUpdate=()=>{};
`;
const entry=`import {createApp,h,ref,reactive,Suspense,nextTick} from 'vue';
import Studio from '~/pages/studio.vue';
window.mountStudio=f=>{
 window.states={};window.guards=[];window.stats={writes:[],reads:0,confirmations:0,nav:[],pending:0};
 window.route=reactive({path:f.path,fullPath:f.path,query:{},params:{}});
 let nodes=structuredClone(f.nodes);
 window.api=async(path,options)=>{
  window.stats.pending++;
  try{
   if(path==='/api/admin/nodes'&&!options?.method){window.stats.reads++;return structuredClone(nodes);}
   if(path.startsWith('/api/admin/nodes')&&options?.method){
    const body=structuredClone(JSON.parse(JSON.stringify(options.body)));window.stats.writes.push({path,method:options.method,body});
    if(options.method==='POST'&&path==='/api/admin/nodes'){nodes.push({id:f.newId,kind:body.kind,parentId:body.parentId,draft:body.content,revision:1,published:null,isPublic:false,publicSince:null,order:0,updatedAt:1});return {id:f.newId};}
    if(options.method==='PATCH'){const item=nodes.find(n=>path.endsWith('/'+n.id));if(!item)throw Error('missing item');item.draft=body.content;item.revision++;return item;}
    throw Error('unexpected write '+path);
   }
   throw Error('unexpected API '+path);
  }finally{window.stats.pending--;}
 };
 window.navigate=async(path)=>{window.stats.nav.push(path);return undefined;};
 const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}},empty={setup(){return ()=>null;}},reference={props:['selectedId','nodes'],setup(p){return ()=>h('div',{'data-fixture-reference':p.selectedId});}};
 const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Studio,f.create?{canonicalCreate:{seriesId:f.series,parentId:f.parent,kind:f.kind}}:{canonicalTarget:{seriesId:f.series,nodeId:f.nodeId,kind:f.kind}})})}});
 root.component('ReaderPanel',pass);root.component('TopicPath',empty);root.component('NuxtLink',pass);root.component('AuthorReferencePanel',reference);root.component('RichContent',empty);root.mount('#root');
};`;
let bundleCache;
async function bundle(){if(bundleCache)return bundleCache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-studio-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-studio',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 b.onLoad({filter:/useDuplicateWordHandoff\.ts$/},async a=>({contents:globals+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')}));
 }}]});bundleCache=result.outputFiles[0].text;return bundleCache;}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
function fixture(condition){
 const series=uid(1),period=uid(2),event=uid(3),newId=uid(4);const create=['区分新規0','出来事新規負年','年数のみ未保存'].includes(condition),kind=['区分新規0','区分編集負年','不正範囲'].includes(condition)?'periodization':'event';const parent=kind==='periodization'?series:period,nodeId=kind==='periodization'?period:event;
 const values={'区分新規0':'0','出来事新規負年':'-5','区分編集負年':'-200','出来事編集0':'0','出来事未設定':'','親区分基準未設定':'7','不正小数':'1.5','不正範囲':'9007199254740992','年数のみ未保存':'-8'};
 const previews={'区分新規0':'0','出来事新規負年':'95','区分編集負年':'-200','出来事編集0':'100','出来事未設定':'readerRefYearUnavailable','親区分基準未設定':'readerRefYearUnavailable','不正小数':'readerRefYearUnavailable','不正範囲':'readerRefYearUnavailable','年数のみ未保存':'92'};
 const invalid=['不正小数','不正範囲'].includes(condition),cancel=condition==='年数のみ未保存';const item=(id,kind,parentId,title,details={})=>({id,kind,parentId,order:0,draft:{title,body:'old',details},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
 const nodes=[item(series,'series',null,'world'),item(period,'periodization',series,'Epoch A',condition==='親区分基準未設定'?{}:{relativeYears:'100'}),item(event,'event',period,'event',{year:'10'})];
 return {series,period,event,newId,create,kind,parent,nodeId,nodes,value:values[condition],preview:previews[condition],invalid,cancel,path:create?`/admin/series/${series}/create/${kind}/${parent}`:`/admin/series/${series}/timeline/${kind==='event'?'events':'periods'}/${nodeId}/edit`};
}
export async function observeGrid(condition){const f=fixture(condition),browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.setContent('<div id="root"></div>');await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountStudio(f),f);
 const form=page.locator(f.create?'form.create-form':'.studio-editor form').first();await form.waitFor({timeout:5000});
 const title=page.getByRole('textbox',{name:f.create?'studioTitleLabel':'studioNameHeading',exact:true});await title.waitFor({timeout:5000});
 const year=page.locator('.timeline-year-editor input'),preview=page.locator('.timeline-year-editor output');
 const hasYear=await year.count()===1;
 if(!f.cancel){await title.fill('updated');const body=page.getByRole('textbox',{name:'studioBodyLabel',exact:true});if(await body.count()===1)await body.fill('description');}
 if(hasYear)await year.fill(f.value);
 const view=hasYear&&await preview.count()===1&&await preview.innerText()===f.preview&&((await year.getAttribute('aria-invalid'))==='true')===f.invalid&&(f.kind!=='event'||(await page.locator('.timeline-year-editor').innerText()).includes('Epoch A'));
 let protectedInput=false,writeOk=false;
 if(f.cancel){const accepted=await page.evaluate(async()=>{const guards=window.guards;return guards.length?await guards[0]({path:'/other'},{path:window.route.path}):undefined;});const stats=await page.evaluate(()=>window.stats);protectedInput=accepted===false&&stats.confirmations===1&&hasYear&&await year.inputValue()===f.value;writeOk=stats.writes.length===0;}
 else{
  await page.getByRole('button',{name:f.create?'studioCreate':'studioSaveDraft',exact:true}).click();await page.waitForTimeout(180);
  const stats=await page.evaluate(()=>window.stats);if(f.invalid){writeOk=stats.writes.length===0;protectedInput=hasYear&&await year.inputValue()===f.value&&await title.inputValue()==='updated';}
  else {const w=stats.writes[0],content={title:'updated',body:'description',details:{[f.kind==='event'?'year':'relativeYears']:f.value}};writeOk=stats.writes.length===1&&w.method===(f.create?'POST':'PATCH')&&isDeepStrictEqual(w.body.content,content)&&(f.create?w.body.kind===f.kind&&w.body.parentId===f.parent:w.path.endsWith('/'+f.nodeId)&&w.body.expectedRevision===1);protectedInput=writeOk;}
 }
 assert.deepEqual(errors,[]);return {output:{'出力.年と所属表示':view,'出力.書込み契約':writeOk,'出力.入力保護':protectedInput},stats:await page.evaluate(()=>window.stats)};
 }finally{await browser.close();}}
