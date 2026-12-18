/** Actual Studio Vue SFC, common TipLinksEditor, TagPicker and master manager. Nuxt autoimports, author API and
 * router are deterministic transport fixtures; no real DB/route conformance
 * claim is made here. The DOM, component handlers and reactive state are real. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {parse,compileScript,compileTemplate} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app');
const globals=`import {useRecoveryConfirmation,useAuthorRecovery} from '~/composables/useAuthorRecovery';
import {ref,shallowRef,reactive,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useAppDialog=()=>({confirm:async()=>{window.stats.confirmations++;return false;}});
const useRoute=()=>window.route;
const useRouter=()=>({currentRoute:computed(()=>window.route),replace:async(to)=>{Object.assign(window.route,to);}});
const useHead=()=>{};
const refreshNuxtData=async()=>{};
const useState=(key,initial)=>window.states[key]??(window.states[key]=ref(initial()));
const useFetch=async(url)=>({data:ref(typeof url==='function'?(url().endsWith('/tree')?window.reader.nodes:window.reader.item):{configured:true,authenticated:true}),pending:ref(false),error:ref(null),refresh:async()=>{},clear:()=>{}});
const usePublicReaderRevalidation=()=>({revalidating:ref(false)});
const isPublicUnavailable=e=>e?.statusCode===404;
const $fetch=(...args)=>window.api(...args);
$fetch.raw=(...args)=>window.apiRaw(...args);
const navigateTo=(...args)=>window.navigate(...args);
const onBeforeRouteLeave=fn=>{window.guards.push(fn);};
const onBeforeRouteUpdate=()=>{};
`;
const entry=`import {createApp,h,ref,reactive,Suspense,nextTick} from 'vue';
import Studio from '~/components/AuthorNodeEditor.vue';
import PageTitle from '~/components/PageTitle.vue';
let mounted;window.mountStudio=f=>{
 if(mounted)mounted.unmount();
 window.states={};window.guards=[];window.stats={writes:[],reads:0,tagReads:[],confirmations:0,nav:[],pending:0,failTagRead:false};
 window.route=reactive({path:f.path,fullPath:f.path,query:{},params:{}});
 let nodes=structuredClone(f.nodes),catalog=structuredClone(f.catalog);
 window.api=async(path,options)=>{
  window.stats.pending++;
  try{
   if(path==='/api/admin/nodes'&&!options?.method)throw Error('Unscoped author read');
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
 window.apiRaw=async(path,options)=>{const q=options?.query;
 if(path!=='/api/admin/editor-context'||!q||q.kind!==f.kind)throw Error('Unexpected editor context '+path+' '+JSON.stringify(q));
 const initialCreate=f.create&&f.parent&&q.mode==='create'&&q.seriesId===f.series&&q.id===f.parent;
 const initialEdit=!f.create&&q.mode==='edit'&&q.seriesId===f.series&&q.id===f.nodeId;
 const createdEdit=f.create&&q.mode==='edit'&&q.seriesId===(f.series??f.newId)&&q.id===f.newId&&nodes.some(n=>n.id===f.newId);
 if(!initialCreate&&!initialEdit&&!createdEdit)throw Error('Unexpected editor query '+JSON.stringify(q));
 window.stats.reads++;return {_data:structuredClone(nodes).map(n=>({...n,editable:q.mode==='edit'&&n.id===q.id})),headers:new Headers({'X-Eternalia-Server-Time':'1000'})};
 };
 window.navigate=async(path)=>{window.stats.nav.push(path);return undefined;};
 const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}},empty={setup(){return ()=>null;}},reference={props:['selectedId','nodes'],setup(p){return ()=>h('div',{'data-fixture-reference':p.selectedId});}};
 const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Studio,f.create?{canonicalCreate:{seriesId:f.series,parentId:f.parent,kind:f.kind}}:{canonicalTarget:{seriesId:f.series,nodeId:f.nodeId,kind:f.kind}})})}});
 root.component('ReaderPanel',pass);root.component('PageTitle',PageTitle);root.component('TopicPath',empty);root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.component('AuthorReferencePanel',reference);root.component('RichContent',empty);root.component('LanguageStructureEditor',empty);root.component('WordMeaningsEditor',empty);root.mount('#root');mounted=root;
};
`;
let bundleCache;
async function bundle(){if(bundleCache)return bundleCache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-studio-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-studio',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/useAuthorRecovery\.ts$/},async a=>{
   const imports=globals.split('\n').filter(line=>/^const use(UiLocale|AppDialog)=|^import \{translateUiMessage\}/.test(line)).join('\n');
   return {contents:imports+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')};
 });
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);if(!descriptor.script&&!descriptor.scriptSetup){const tpl=compileTemplate({source:descriptor.template.content,filename:a.path,id:a.path});assert.deepEqual(tpl.errors,[]);return {contents:tpl.code+'\nexport default {render};',loader:'js',resolveDir:resolve(a.path,'..')};}const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 b.onLoad({filter:/(useDuplicateWordHandoff|useWordInput)\.ts$/},async a=>({contents:globals+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')}));
 }}]});bundleCache=result.outputFiles[0].text;return bundleCache;}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const series=uid(1),volume=uid(2),part=uid(3),language=uid(4),grammar=uid(5),newId=uid(90);
const node=(id,kind,parentId,title,body='')=>({id,kind,parentId,order:0,draft:{title,body,details:{}},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
const nodes=[node(series,'series',null,'World','系列本文'),node(volume,'volume',series,'Arc','編本文'),node(part,'part',volume,'Part','部本文'),node(language,'language',series,'Lang'),node(grammar,'grammar',language,'Grammar','文法本文')];
export async function observeProse(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://fixture.invalid/',route=>route.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));await page.goto('https://fixture.invalid/');await page.addScriptTag({content:await bundle()});
  const results={},root='/admin/series/'+series;
  for(const [kind,parent,id,label,key,group] of [
   ['series',null,series,'studioOverviewLabel','系列概要',null],['volume',series,volume,'studioOverviewLabel','編概要','stories/volumes'],['part',volume,part,'studioSynopsisLabel','部梗概','stories/parts'],['grammar',language,grammar,'studioGrammarExplanationLabel','文法解説','dictionaries/grammar']]){
   const input='初期文章\n｜親文字《読み》', fixture={series:kind==='series'?null:series,parent,nodeId:id,kind,create:true,path:kind==='series'?'/admin/series/create':root+'/create/'+kind+'/'+parent,tagApi:root+'/masters/tags',catalog:[],nodes,newId};
   await page.evaluate(f=>window.mountStudio(f),fixture);const form=page.locator('form.create-form');await form.waitFor();const field=form.getByLabel(label,{exact:true});let saved=false;
   if(await field.count()===1){
    await field.fill(input);await form.getByRole('button',{name:'studioCancel',exact:true}).click();
    const held=await field.inputValue()===input&&(await page.evaluate(()=>window.stats.confirmations))===1&&(await page.evaluate(()=>window.stats.writes.length))===0;
    await form.locator('input[data-field="title"]').fill('New '+kind);await form.getByRole('button',{name:'studioCreate',exact:true}).click();await page.waitForFunction(()=>window.stats.writes.length>0&&window.stats.pending===0);
    const sent=(await page.evaluate(()=>window.stats.writes))[0];saved=held&&sent.method==='POST'&&sent.body.kind===kind&&sent.body.parentId===parent&&sent.body.content.body===input;
   }
   await page.evaluate(f=>window.mountStudio(f),{...fixture,create:false,series,path:kind==='series'?root+'/edit':root+'/'+group+'/'+id+'/edit'});const edit=page.locator('.studio-editor > form');await edit.waitFor();const edited=edit.getByLabel(label,{exact:true});
   results['出力.'+key]=saved&&await edited.count()===1&&await edited.inputValue()===nodes.find(n=>n.id===id).draft.body;
  }
  console.log('initial prose observed',JSON.stringify(results));assert.deepEqual(errors,[]);return results;
 }finally{await browser.close();}
}
