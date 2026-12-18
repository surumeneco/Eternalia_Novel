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
import {ref,shallowRef,reactive,computed,watch,onMounted,onBeforeUnmount,nextTick,watchEffect,toRef,unref} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const refreshNuxtData=async()=>{};
const useAppDialog=()=>({confirm:async()=>{window.stats.confirmations++;return false;}});
const useRoute=()=>window.route;
const useRouter=()=>({currentRoute:computed(()=>window.route),replace:async(to)=>{Object.assign(window.route,to);}});
const useHead=()=>{};

const useState=(key,initial)=>window.states[key]??(window.states[key]=ref(initial()));
const useFetch=async()=>({data:ref({configured:true,authenticated:true}),pending:ref(false),refresh:async()=>{}});
const $fetch=(...args)=>window.api(...args);
$fetch.raw=(...args)=>window.apiRaw(...args);
const navigateTo=(...args)=>window.navigate(...args);
const onBeforeRouteLeave=fn=>{window.guards.push(fn);};
const onBeforeRouteUpdate=()=>{};
`;
const entry=`import {createApp,h,ref,reactive,Suspense,nextTick} from 'vue';
import Studio from '~/components/AuthorNodeEditor.vue';
import TopicPath from '~/components/TopicPath.vue';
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
 root.component('ReaderPanel',pass);root.component('TopicPath',TopicPath);root.component('PageTitle',PageTitle);root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.component('AuthorReferencePanel',reference);root.component('RichContent',empty);root.component('LanguageStructureEditor',empty);root.component('WordMeaningsEditor',empty);root.mount('#root');mounted=root;
};`;
let bundleCache;
async function bundle(){if(bundleCache)return bundleCache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-studio-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-studio',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/useAuthorRecovery\.ts$/},async a=>{
   const imports=globals.split('\n').filter(line=>/^const use(UiLocale|AppDialog)=|^import \{translateUiMessage\}/.test(line)).join('\n');
   return {contents:imports+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')};
 });
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);if(!descriptor.script&&!descriptor.scriptSetup){const tpl=compileTemplate({source:descriptor.template.content,filename:a.path,id:a.path});assert.deepEqual(tpl.errors,[]);return {contents:tpl.code+'\nexport default {render};',loader:'js',resolveDir:resolve(a.path,'..')};}const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+(a.path.endsWith('TipSectionDrafts.vue')?"import {useId} from 'vue';\n":"")+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 b.onLoad({filter:/(useDuplicateWordHandoff|useWordInput)\.ts$/},async a=>({contents:globals+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')}));
 }}]});bundleCache=result.outputFiles[0].text;return bundleCache;}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const kinds=['series','volume','part','chapter','category','tip','tipSection','language','word','grammar','periodization','event'];
const labels={series:'studioKindSeries',volume:'studioKindVolume',part:'studioKindPart',chapter:'chapter',category:'studioKindCategory',tip:'tip',tipSection:'tipSection',language:'studioKindLanguage',word:'word',grammar:'grammar',periodization:'studioKindPeriodization',event:'event'};
const parents={series:null,volume:'series',part:'volume',chapter:'part',category:'series',tip:'category',tipSection:'tip',language:'series',word:'language',grammar:'language',periodization:'series',event:'periodization'};
const ids=Object.fromEntries(kinds.map((k,i)=>[k,uid(i+1)]));
const nodes=kinds.map(kind=>({id:ids[kind],kind,parentId:parents[kind]?ids[parents[kind]]:null,order:0,draft:{title:'Fixture '+kind,body:'',details:kind==='periodization'?{relativeYears:'100'}:kind==='event'?{year:'-2'}:{}},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1}));
const groups={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',category:'settings/categories',tip:'settings/tips',tipSection:'settings/sections',language:'dictionaries/languages',word:'dictionaries/words',grammar:'dictionaries/grammar',periodization:'timeline/periods',event:'timeline/events'};
const areaLabels={stories:'stories',settings:'tips',dictionaries:'dictionaries',timeline:'timeline'};
export async function observeNavigation(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://fixture.invalid/',route=>route.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));
  await page.goto('https://fixture.invalid/');await page.addScriptTag({content:await bundle()});
  let headings=true,crumbs=true,returns=true,noLegacy=true,writeOk=true;
  for(const kind of kinds){for(const create of [true,false]){
   const series=create&&kind==='series'?null:ids.series,parent=create&&parents[kind]?ids[parents[kind]]:null,nodeId=create?null:ids[kind];
   const root='/admin/series/'+ids.series;
   const path=create?(kind==='series'?'/admin/series/create':root+'/create/'+kind+'/'+parent):(kind==='series'?root+'/edit':root+'/'+groups[kind]+'/'+nodeId+'/edit');
   await page.evaluate(f=>window.mountStudio(f),{series,parent,nodeId,kind,create,path,tagApi:`/api/admin/series/${ids.series}/masters/tags`,catalog:[],nodes,newId:uid(90)});
   const form=page.locator(create?'form.create-form':'.studio-editor > form');try{await form.waitFor({timeout:5000});}catch(error){throw new Error('form not mounted: '+kind+' '+create+' errors='+JSON.stringify(errors),{cause:error});}
   const expectedTitle=labels[kind]+'：'+(create?'studioCreate':'Fixture '+kind);
   const h1=await page.locator('h1').allTextContents();
   const actual=await page.locator('.topic-path a').evaluateAll(items=>items.map(a=>[a.getAttribute('href'),a.textContent.trim()]));
   const expected=[['/','home'],['/admin','adminHome'],['/admin/series','studioKindSeries']];
   if(kind!=='series'){
     const area=groups[kind].split('/')[0], areaPath=root+'/'+area;
     expected.push([root,'Fixture series'],[areaPath,areaLabels[area]]);
     if(kind==='tipSection')expected.push([root+'/settings/tips','tip'],[root+'/settings/tips/'+ids.tip+'/edit','Fixture tip']);
     else if(kind!=='language')expected.push([root+'/'+groups[kind],labels[kind]]);
   }
   const current=await page.locator('.topic-path [aria-current="page"]').allTextContents();
   const headingOk=isDeepStrictEqual(h1,[expectedTitle]);
   const crumbOk=isDeepStrictEqual(actual,expected)&&isDeepStrictEqual(current,[expectedTitle]);
   const returnOk=actual.at(-1)?.[0]===expected.at(-1)[0];
   const legacyOk=await page.locator('a[href^="/studio"], .studio-title, .studio-sidebar').count()===0;
   headings&&=headingOk;crumbs&&=crumbOk;returns&&=returnOk;noLegacy&&=legacyOk;
   const stats=await page.evaluate(()=>window.stats);writeOk&&=stats.writes.length===0&&stats.nav.length===0;
   if(!headingOk||!crumbOk||!returnOk||!legacyOk)console.log('navigation mismatch',kind,create,{h1,actual,current,headingOk,crumbOk,returnOk,legacyOk});
  }}
  assert.deepEqual(errors,[]);return {output:{'出力.主見出し':headings,'出力.正規現在地':crumbs,'出力.所属復帰':returns,'出力.旧管理操作なし':noLegacy,'出力.書込なし':writeOk}};
 }finally{await browser.close();}
}
