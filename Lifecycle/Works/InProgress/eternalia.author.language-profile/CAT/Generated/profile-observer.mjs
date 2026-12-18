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
const useAppDialog=()=>({confirm:async()=>{window.stats.confirmations++;return false;}});
const useRoute=()=>window.route;
const useRouter=()=>({currentRoute:computed(()=>window.route),replace:async(to)=>{Object.assign(window.route,to);}});
const useHead=()=>{};
const refreshNuxtData=async()=>{};
const useState=(key,initial)=>window.states[key]??(window.states[key]=ref(initial()));
const useFetch=async(url)=>{const path=typeof url==='function'?url():url;let value;if(path==='/api/auth/me')value={configured:true,authenticated:true};else {const f=window.reader,expected='/api/public/series/'+encodeURIComponent(f.series)+'/screen/'+(f.detail?'detail/'+encodeURIComponent(f.item.id):'dictionaries/'+encodeURIComponent(f.series));if(path!==expected)throw Error('Unexpected reader URL '+path);value=f.nodes.map(n=>({...n,publicSince:n.publicSince??n.publishedAt}));}return {data:ref(value),pending:ref(false),error:ref(null),refresh:async()=>{},clear:()=>{}};};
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
import LanguageStructureEditor from '~/components/LanguageStructureEditor.vue';
import Detail from '~/components/ReaderDomainDetail.vue';
import Listing from '~/components/ReaderDomainListing.vue';
import CardLink from '~/components/CardLink.vue';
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
 root.component('ReaderPanel',pass);root.component('PageTitle',PageTitle);root.component('TopicPath',empty);root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.component('AuthorReferencePanel',reference);root.component('RichContent',empty);root.component('LanguageStructureEditor',LanguageStructureEditor);root.component('WordMeaningsEditor',empty);root.mount('#root');mounted=root;
};
window.mountReader=f=>{if(mounted)mounted.unmount();window.reader=f;window.route=reactive({path:f.path,fullPath:f.path,query:{},params:{}});const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}},empty={setup(){return ()=>null;}};const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>f.detail?h(Detail,{seriesId:f.series,nodeId:f.item.id,kind:'language',languageDetails:true}):h(Listing,{seriesId:f.series,area:'dictionaries'})})}});for(const name of ['ReaderPanel','ReadingSkeleton'])root.component(name,pass);for(const name of ['TopicPath','AuthorEditLink','AuthorCreateLink','RichContent','TipLinksReader','WordMeaningsReader','LanguageStructureReader'])root.component(name,empty);root.component('CardLink',CardLink);root.component('PageTitle',PageTitle);root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:p.to},ctx.slots.default?.());}});root.mount('#root');mounted=root;};`;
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
const series=uid(1),lang=uid(2),other=uid(3),grammar=uid(4),foreignGrammar=uid(5),secondGrammar=uid(6),newId=uid(90);
const node=(id,kind,parentId,title,details={},order=0)=>({id,kind,parentId,order,draft:{title,body:'',details},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
const nodes=[node(series,'series',null,'World'),node(lang,'language',series,'Lang',{usagePeriod:'古代',characters:'[]',wordClasses:'[]'}),node(other,'language',series,'Other'),node(grammar,'grammar',lang,'Grammar first',{},0),node(foreignGrammar,'grammar',other,'Foreign grammar'),node(secondGrammar,'grammar',lang,'Grammar second',{},1)];
export async function observeProfile(publicNodes){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://fixture.invalid/',route=>route.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));await page.goto('https://fixture.invalid/');await page.addScriptTag({content:await bundle()});
  const root='/admin/series/'+series, path=root+'/create/language/'+series, edit=root+'/dictionaries/languages/'+lang+'/edit';
  const mount=async create=>{await page.evaluate(f=>window.mountStudio(f),{series,parent:series,nodeId:lang,kind:'language',create,path:create?path:edit,tagApi:`/api/admin/series/${series}/masters/tags`,catalog:[],nodes,newId});const form=page.locator(create?'form.create-form':'.studio-editor > form');await form.waitFor();return form;};
  let form=await mount(true);let field=form.getByLabel('languageUsagePeriod',{exact:true});let overview=form.getByLabel('studioOverviewLabel',{exact:true});
  let createOk=false, editOk=false, cancelOk=false, grammarOk=false;
  if(await field.count()===1&&await overview.count()===1){
    await field.fill('古代〜中世');await form.getByRole('button',{name:'studioCancel',exact:true}).click();
    cancelOk=await field.inputValue()==='古代〜中世'&&(await page.evaluate(()=>window.stats.confirmations))===1&&(await page.evaluate(()=>window.stats.writes.length))===0;
    await form.locator('input[data-field="title"]').fill('New language');await overview.fill('説明');await form.getByRole('button',{name:'studioCreate',exact:true}).click();
    await page.waitForFunction(()=>window.stats.writes.length>0&&window.stats.pending===0);
    const sent=(await page.evaluate(()=>window.stats.writes))[0];createOk=sent.method==='POST'&&sent.body.kind==='language'&&sent.body.parentId===series&&sent.body.content.body==='説明'&&sent.body.content.details.usagePeriod==='古代〜中世'&&sent.body.content.details.characters==='[]'&&sent.body.content.details.wordClasses==='[]';
  }
  form=await mount(false);field=form.getByLabel('languageUsagePeriod',{exact:true});
  if(await field.count()===1){const initial=await field.inputValue();await field.fill('近代');await form.getByRole('button',{name:'studioSaveDraft',exact:true}).click();await page.waitForFunction(()=>window.stats.writes.length>0&&window.stats.pending===0,undefined,{timeout:10000}).catch(async error=>{throw new Error('Edit save observation: '+JSON.stringify({errors,alerts:await page.getByRole('alert').allTextContents(),stats:await page.evaluate(()=>window.stats)}),{cause:error})});const sent=(await page.evaluate(()=>window.stats.writes))[0];editOk=initial==='古代'&&sent.method==='PATCH'&&sent.path.endsWith('/'+lang)&&sent.body.content.details.usagePeriod==='近代';}
  const links=await form.locator('.language-grammar-list li a').evaluateAll(els=>els.map(el=>el.getAttribute('href')));
  grammarOk=isDeepStrictEqual(links,[root+'/dictionaries/grammar/'+grammar+'/edit',root+'/dictionaries/grammar/'+secondGrammar+'/edit'])&&await form.locator('.language-grammar-list a[href="'+root+'/create/grammar/'+lang+'"]').count()===1;
  const world=publicNodes.find(n=>n.kind==='series'),item=publicNodes.find(n=>n.kind==='language');
  const publicRoot='/series/'+world.id+'/dictionaries';
  await page.evaluate(f=>window.mountReader(f),{nodes:publicNodes,item,series:world.id,path:publicRoot,detail:false});await page.getByRole('heading',{level:1,name:'dictionaries'}).waitFor();
  const listing=await page.locator('.domain-list').innerText();
  await page.evaluate(f=>window.mountReader(f),{nodes:publicNodes,item,series:world.id,path:publicRoot+'/'+item.id+'/details',detail:true});await page.getByRole('heading',{level:1,name:item.content.title}).waitFor();
  const detail=await page.locator('article').innerText();const readerOk=listing.includes('languageUsagePeriod：古代')&&detail.includes('languageUsagePeriod')&&detail.includes('古代')&&!detail.includes('usagePeriod')&&!listing.includes('秘密')&&!detail.includes('秘密');
  console.log('language profile observed',JSON.stringify({createOk,editOk,cancelOk,grammarOk,readerOk,listing,detail,links}));assert.deepEqual(errors,[]);
  return {'出力.作成入力保存':createOk,'出力.編集入力保存':editOk,'出力.取消保護':cancelOk,'出力.読者表示':readerOk,'出力.文法一覧':grammarOk};
 }finally{await browser.close();}
}
