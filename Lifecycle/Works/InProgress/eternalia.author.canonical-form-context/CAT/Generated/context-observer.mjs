/** Actual Studio Vue SFC, common TipLinksEditor, TagPicker and master manager. Nuxt autoimports, author API and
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
let mounted;window.mountStudio=f=>{
 if(mounted)mounted.unmount();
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
 root.component('ReaderPanel',pass);root.component('TopicPath',empty);root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.component('AuthorReferencePanel',reference);root.component('RichContent',empty);root.component('LanguageStructureEditor',empty);root.component('WordMeaningsEditor',empty);root.mount('#root');mounted=root;
};`;
let bundleCache;
async function bundle(){if(bundleCache)return bundleCache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-studio-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-studio',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 b.onLoad({filter:/useDuplicateWordHandoff\.ts$/},async a=>({contents:globals+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')}));
 }}]});bundleCache=result.outputFiles[0].text;return bundleCache;}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const kinds=['series','volume','part','chapter','category','tip','tipSection','language','word','grammar','periodization','event'];
const labels={series:'studioKindSeries',volume:'studioKindVolume',part:'studioKindPart',chapter:'chapter',category:'studioKindCategory',tip:'tip',tipSection:'tipSection',language:'studioKindLanguage',word:'word',grammar:'grammar',periodization:'studioKindPeriodization',event:'event'};
const parents={series:null,volume:'series',part:'volume',chapter:'part',category:'series',tip:'category',tipSection:'tip',language:'series',word:'language',grammar:'language',periodization:'series',event:'periodization'};
const ids=Object.fromEntries(kinds.map((k,i)=>[k,uid(i+1)]));
const nodes=kinds.map(kind=>({id:ids[kind],kind,parentId:parents[kind]?ids[parents[kind]]:null,order:0,draft:{title:'Fixture '+kind,body:'',details:kind==='periodization'?{relativeYears:'100'}:kind==='event'?{year:'-2'}:{}},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1}));
const groups={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',category:'settings/categories',tip:'settings/tips',tipSection:'settings/sections',language:'dictionaries/languages',word:'dictionaries/words',grammar:'dictionaries/grammar',periodization:'timeline/periods',event:'timeline/events'};
const expected={part:['volume'],chapter:['volume','part'],tip:['category'],tipSection:['tip'],word:['language'],grammar:['language'],event:['periodization']};
const plain=xs=>xs.map(k=>labels[k]+'：Fixture '+k);
export async function observeContext(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  // A routed, isolated document origin enables sessionStorage used by chapter recovery.
  await page.route('http://fixture.invalid/',route=>route.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));
  await page.goto('http://fixture.invalid/');await page.addScriptTag({content:await bundle()});
  let kindOk=true,parentOk=true,writeOk=true;
  for(const kind of kinds){
   for(const create of [true,false]){
    const series=create&&kind==='series'?null:ids.series,parent=create&&parents[kind]?ids[parents[kind]]:null,nodeId=create?null:ids[kind];
    const root='/admin/series/'+ids.series;
    const path=create?(kind==='series'?'/admin/series/create':root+'/create/'+kind+'/'+parent):(kind==='series'?root+'/edit':root+'/'+groups[kind]+'/'+nodeId+'/edit');
    await page.evaluate(f=>window.mountStudio(f),{series,parent,nodeId,kind,create,path,tagApi:`/api/admin/series/${ids.series}/masters/tags`,catalog:[],nodes,newId:uid(90)});
    const form=page.locator(create?'form.create-form':'.studio-editor > form');try{await form.waitFor({timeout:5000});}catch(error){throw new Error('form not mounted: '+kind+' '+create+' errors='+JSON.stringify(errors),{cause:error});}
    if(create){const display=form.locator('.create-kind');const actual=await display.count()?await display.innerText():'';const kindSelect=await form.getByRole('combobox',{name:'studioKindLabel',exact:true}).count();const ok=actual==='studioKindLabel：'+labels[kind]&&kindSelect===0;kindOk=kindOk&&ok;if(!ok)console.log('kind mismatch',kind,actual,kindSelect);}
    let actual=[];
    if(kind==='event')actual=await form.locator('.timeline-year-editor .year-information').first().locator('dd').allTextContents();
    else if(kind==='tipSection'&&!create)actual=await page.locator('.tip-section-parent a').allTextContents();
    else if(create&&['tip','tipSection'].includes(kind))actual=await form.locator('.tip-create-parent').allTextContents();
    else actual=await page.locator(create?'.create-parent':'.edit-parent').allTextContents();
    const want=kind==='event'?['Fixture periodization']:kind==='tipSection'&&!create?['tipSectionBack：Fixture tip']:plain(expected[kind]??[]);
    const ok=isDeepStrictEqual(actual,want)&&await page.locator('.studio-sidebar').count()===0;
    parentOk=parentOk&&ok;if(!ok)console.log('parent mismatch',kind,create,actual,want);
    const stats=await page.evaluate(()=>window.stats);writeOk=writeOk&&stats.writes.length===0&&stats.nav.length===0;
   }
  }
  assert.deepEqual(errors,[]);return {output:{'出力.種別表示適合':kindOk,'出力.所属表示適合':parentOk,'出力.書込みなし':writeOk}};
 }finally{await browser.close();}
}
