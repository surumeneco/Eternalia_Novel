/** Actual Studio Vue SFC, common TagPicker and master manager. Nuxt autoimports, author API and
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
 window.states={};window.guards=[];window.stats={writes:[],reads:0,tagReads:[],confirmations:0,nav:[],pending:0,failTagRead:false};
 window.route=reactive({path:f.path,fullPath:f.path,query:{},params:{}});
 let nodes=structuredClone(f.nodes),catalog=structuredClone(f.catalog);
 window.api=async(path,options)=>{
  window.stats.pending++;
  try{
   if(path==='/api/admin/nodes'&&!options?.method){window.stats.reads++;return structuredClone(nodes);}
   if(path===f.tagApi){
    if(!options?.method){window.stats.tagReads.push(path);if(window.stats.failTagRead)throw Error('catalog unavailable');return structuredClone(catalog);}
    if(options.method==='POST'){const body=JSON.parse(JSON.stringify(options.body));catalog.push({...body,id:f.addedId,seriesId:f.series,revision:1});return catalog.at(-1);}
   }
   if(path.startsWith('/api/admin/nodes')&&options?.method){
    const body=structuredClone(JSON.parse(JSON.stringify(options.body)));window.stats.writes.push({path,method:options.method,body});
    if(options.method==='POST'&&path==='/api/admin/nodes'){if(f.reject)throw Error('creation rejected');nodes.push({id:f.newId,kind:body.kind,parentId:body.parentId,draft:body.content,revision:1,published:null,isPublic:false,publicSince:null,order:0,updatedAt:1});return {id:f.newId};}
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
 const series=uid(1),parent=uid(2),newId=uid(3),firstId=uid(4),secondId=uid(5),addedId=uid(6),foreign=uid(7);
 const item=(id,kind,parentId,title,details={})=>({id,kind,parentId,order:0,draft:{title,body:'',details},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
 return {series,parent,newId,firstId,secondId,addedId,foreign,create:true,kind:'tip',reject:condition==='作成拒否',cancel:condition==='取消',path:`/admin/series/${series}/create/tip/${parent}`,tagApi:`/api/admin/series/${series}/masters/tags`,nodes:[item(series,'series',null,'world'),item(parent,'category',series,'category'),item(foreign,'series',null,'other world')],catalog:[{id:firstId,seriesId:series,group:'group',name:'existing one',order:1,revision:1},{id:secondId,seriesId:series,group:'group',name:'existing two',order:2,revision:1}]};
}
export async function observeCreate(condition){
 const f=fixture(condition),browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.setContent('<div id="root"></div>');await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountStudio(f),f);
  const form=page.locator('form.create-form');await form.waitFor({timeout:5000});
  const title=form.locator('input[maxlength="150"]'),body=form.locator('textarea[maxlength="100000"]'),picker=form.locator('.tag-picker');
  const result=(candidate,input,write,leave)=>({output:{'出力.候補適合':candidate,'出力.入力保持':input,'出力.書込み適合':write,'出力.離脱適合':leave}});
  if(!await picker.count()||!await body.count()){console.log('Expected creation controls missing:',{picker:await picker.count(),body:await body.count()});assert.deepEqual(errors,[]);return result(false,false,false,false);}
  if(!f.cancel){await title.fill('new setting');await body.fill('draft summary');}
  const select=picker.locator('select');await select.locator(`option[value="${f.firstId}"]`).waitFor({state:'attached'});
  const options=()=>select.locator('option').evaluateAll(items=>items.map(item=>item.value).filter(Boolean));
  let candidate=isDeepStrictEqual(await options(),[f.firstId,f.secondId]);
  await select.selectOption(f.firstId);await picker.getByRole('button',{name:'タグを追加',exact:true}).click();
  const selected=()=>picker.locator('.tag-list li span').allTextContents();
  let input=isDeepStrictEqual(await selected(),['existing one']);
  if(f.cancel){
    await form.getByRole('button',{name:'studioCancel',exact:true}).click();
    const stats=await page.evaluate(()=>window.stats);
    assert.deepEqual(errors,[]);
    return result(candidate&&isDeepStrictEqual(await options(),[f.secondId]),input&&isDeepStrictEqual(await selected(),['existing one'])&&await title.inputValue()===''&&await body.inputValue()==='',stats.writes.length===0,stats.confirmations===1&&stats.nav.length===0&&await form.count()===1);
  }
  const link=picker.getByRole('link',{name:'tagMaster',exact:true});await link.scrollIntoViewIfNeeded();const y=await page.evaluate(()=>window.scrollY);
  const before=await page.evaluate(()=>window.stats.tagReads.length);await link.click();
  const modal=page.locator('dialog.tag-management-dialog[open]');await modal.getByRole('textbox',{name:'新規タググループ'}).fill('group');await modal.getByRole('textbox',{name:'新規名称'}).fill('new master');await modal.getByRole('button',{name:'追加',exact:true}).click();await modal.getByText('項目を追加しました。',{exact:true}).waitFor();
  if(f.reject)await page.evaluate(()=>window.stats.failTagRead=true);
  await modal.getByRole('button',{name:'編集に戻る',exact:true}).click();await modal.waitFor({state:'hidden'});
  if(f.reject)await picker.getByRole('alert').waitFor();else await select.locator(`option[value="${f.addedId}"]`).waitFor({state:'attached'});
  const statsBefore=await page.evaluate(()=>window.stats);
  candidate&&=isDeepStrictEqual(await options(),f.reject?[f.secondId]:[f.secondId,f.addedId])&&statsBefore.tagReads.length>=before+2&&statsBefore.tagReads.every(path=>path===f.tagApi);
  input&&=await title.inputValue()==='new setting'&&await body.inputValue()==='draft summary'&&isDeepStrictEqual(await selected(),['existing one'])&&Math.abs(await page.evaluate(()=>window.scrollY)-y)<=2;
  await select.selectOption(f.reject?f.secondId:f.addedId);await picker.getByRole('button',{name:'タグを追加',exact:true}).click();
  await form.getByRole('button',{name:'studioCreate',exact:true}).click();await page.waitForFunction(()=>window.stats.writes.length===1&&window.stats.pending===0);
  if(!f.reject)await page.waitForFunction(()=>window.stats.nav.length===1);else await page.getByText('studioSaveError',{exact:true}).waitFor();
  const stats=await page.evaluate(()=>window.stats),w=stats.writes[0];const expected=[f.firstId,f.reject?f.secondId:f.addedId];
  const write=statsBefore.writes.length===0&&stats.writes.length===1&&w.method==='POST'&&w.path==='/api/admin/nodes'&&w.body.kind==='tip'&&w.body.parentId===f.parent&&w.body.isPublic!==true&&w.body.content.title==='new setting'&&w.body.content.body==='draft summary'&&isDeepStrictEqual(JSON.parse(w.body.content.details.tagIds??'[]'),expected);
  const leave=f.reject?await form.count()===1&&await title.inputValue()==='new setting'&&await body.inputValue()==='draft summary'&&isDeepStrictEqual(await selected(),['existing one','existing two'])&&stats.nav.length===0:stats.nav.length===1&&stats.nav[0].includes(f.newId+'/edit');
  assert.deepEqual(errors,[]);return result(candidate,input,write,leave);
 }finally{await browser.close();}
}
