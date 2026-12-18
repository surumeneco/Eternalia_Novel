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
const globals=`import {useRecoveryConfirmation,useAuthorRecovery} from '~/composables/useAuthorRecovery';
import {ref,shallowRef,reactive,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue';
import {translateUiMessage} from '~/composables/useUiLocale';
const useUiLocale=()=>({t:key=>translateUiMessage(key,window.locale),language:ref(window.locale)});
const refreshNuxtData=async()=>{};
const useAppDialog=()=>({confirm:async()=>{window.stats.confirmations++;return false;}});
const useRoute=()=>window.route;
// Head metadata is outside this field-validation observer; tested by the real SSR/browser title suite.
const useHead=()=>{};
const useRouter=()=>({currentRoute:ref(window.route)});
const useState=(key,initial)=>window.states[key]??(window.states[key]=ref(initial()));
const useFetch=async()=>({data:ref({configured:true,authenticated:true}),pending:ref(false),refresh:async()=>{}});
const $fetch=Object.assign((...args)=>window.api(...args),{raw:async(path,options)=>({ _data:await window.api(path,options),headers:new Headers({'X-Eternalia-Server-Time':'1767225600000'}) })});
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
 window.locale=f.locale;window.states={};window.guards=[];window.stats={writes:[],reads:0,tagReads:[],confirmations:0,nav:[],pending:0,failTagRead:false};
 window.route=reactive({path:f.path,fullPath:f.path,query:{},params:{}});
 let nodes=structuredClone(f.nodes),catalog=structuredClone(f.catalog);
 window.api=async(path,options)=>{
  window.stats.pending++;
  try{
   if(path==='/api/admin/editor-context'&&!options?.method){
      window.stats.reads++;
      const q=options?.query, mode=f.create?'create':'edit', id=f.create?f.parent:f.nodeId;
      if(q?.mode!==mode||q.seriesId!==f.series||q.kind!==f.kind||q.id!==id)throw Error('Unexpected editor context query');
      const context=[];let node=nodes.find(n=>n.id===id);
      while(node){
        const target=mode==='edit'&&node.id===id;
        const draft=target?structuredClone(node.draft):{title:node.draft.title,details:node.kind==='periodization'&&f.kind==='event'?{relativeYears:node.draft.details.relativeYears}: {}};
        context.push({...structuredClone(node),editable:target,draft,published:node.published?{...node.published,value:{title:node.published.value.title}}:null});
        node=nodes.find(n=>n.id===node.parentId);
      }
      return context.reverse();
    }
   if(path===f.tagApi){
    if(!options?.method){window.stats.tagReads.push(path);if(window.stats.failTagRead)throw Error('catalog unavailable');return structuredClone(catalog);}
    if(options.method==='POST'){const body=JSON.parse(JSON.stringify(options.body));catalog.push({...body,id:f.addedId,seriesId:f.series,revision:1});return catalog.at(-1);}
   }
   if(path.startsWith('/api/admin/nodes')&&options?.method){
    const body=structuredClone(JSON.parse(JSON.stringify(options.body)));window.stats.writes.push({path,method:options.method,body});
    if(body.content && !body.content.title.trim())throw {statusCode:400,data:{message:'タイトルを入力してください。'}};
    if(options.method==='POST'&&path==='/api/admin/nodes'){if(f.reject)throw Error('creation rejected');nodes.push({id:f.newId,kind:body.kind,parentId:body.parentId,draft:body.content,revision:1,published:null,isPublic:false,publicSince:null,order:0,updatedAt:1});return {id:f.newId};}
    if(options.method==='POST'&&path.endsWith('/visibility')){return {};}
    if(options.method==='PATCH'){const item=nodes.find(n=>path.endsWith('/'+n.id));if(!item)throw Error('missing item');item.draft=body.content;item.revision++;return item;}
    throw Error('unexpected write '+path);
   }
   throw Error('unexpected API '+path);
  }finally{window.stats.pending--;}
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
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 b.onLoad({filter:/(useDuplicateWordHandoff|useWordInput)\.ts$/},async a=>({contents:globals+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')}));
 }}]});bundleCache=result.outputFiles[0].text;return bundleCache;}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const kinds=['series','volume','part','chapter','category','tip','tipSection','language','word','grammar','periodization','event'];
const labels={series:'studioKindSeries',volume:'studioKindVolume',part:'studioKindPart',chapter:'chapter',category:'studioKindCategory',tip:'tip',tipSection:'tipSection',language:'studioKindLanguage',word:'word',grammar:'grammar',periodization:'studioKindPeriodization',event:'event'};
const parents={series:null,volume:'series',part:'volume',chapter:'part',category:'series',tip:'category',tipSection:'tip',language:'series',word:'language',grammar:'language',periodization:'series',event:'periodization'};
const ids=Object.fromEntries(kinds.map((k,i)=>[k,uid(i+1)]));
const nodes=kinds.map(kind=>({id:ids[kind],kind,parentId:parents[kind]?ids[parents[kind]]:null,order:0,draft:{title:'Fixture '+kind,body:'',details:kind==='periodization'?{relativeYears:'100'}:kind==='event'?{year:'-2'}:{}},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1}));
const groups={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',category:'settings/categories',tip:'settings/tips',tipSection:'settings/sections',language:'dictionaries/languages',word:'dictionaries/words',grammar:'dictionaries/grammar',periodization:'timeline/periods',event:'timeline/events'};
async function associated(field){return field.evaluate(el=>{
 const id=el.getAttribute('aria-describedby');const desc=id&&document.getElementById(id);
 return {invalid:el.getAttribute('aria-invalid')==='true',focused:document.activeElement===el,text:desc?.textContent?.trim()??'',value:el.value};
});}
export async function observeFields(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://fixture.invalid/',route=>route.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));
  await page.goto('https://fixture.invalid/');await page.addScriptTag({content:await bundle()});
  const result={'出力.必須欄特定':true,'出力.整数欄特定':true,'出力.日時欄特定':true,'出力.入力保持':true,'出力.不正時書込なし':true,'出力.修正後解除':true};
  const check=(key,value,context)=>{if(!value)console.log('field validation mismatch',key,context);result[key]&&=!!value;};
  for(const locale of ['ja','en']){
   for(const create of [true,false]){
    const kind='event',root='/admin/series/'+ids.series;
    const fixtureNodes=structuredClone(nodes);const event=fixtureNodes.find(n=>n.id===ids.event);event.published={value:event.draft,sourceRevision:1,publishedAt:1,parentId:event.parentId,order:0};event.isPublic=true;
    await page.evaluate(f=>window.mountStudio(f),{locale,series:ids.series,parent:ids.periodization,nodeId:ids.event,kind,create,path:create?root+'/create/event/'+ids.periodization:root+'/timeline/events/'+ids.event+'/edit',tagApi:`/api/admin/series/${ids.series}/masters/tags`,catalog:[],nodes:fixtureNodes,newId:uid(90)});
    const form=page.locator(create?'form.create-form':'.studio-editor > form');await form.waitFor({timeout:5000}).catch(async e=>{throw Error(String(e)+'; page errors='+JSON.stringify(errors)+'; body='+ (await page.locator('body').innerText()).slice(0,500));});
    const title=form.locator('input[required][data-field="title"]'),year=form.locator('.timeline-year-editor input'),body=form.locator('textarea').first(),submit=form.locator('button[type="submit"]');
    const label=locale==='ja'?'出来事名':'Event name';
    await body.fill('Preserve input');await year.fill('0');await title.fill('');await submit.click();
    const blank=await associated(title);check('出力.必須欄特定',blank.invalid&&blank.focused&&blank.text.includes(label),{locale,create,blank});
    await title.fill('   ');await submit.click();await page.waitForTimeout(100);
    const titleState=await associated(title);check('出力.必須欄特定',titleState.invalid&&titleState.focused&&titleState.text.includes(label),{locale,create,titleState});
    check('出力.入力保持',titleState.value==='   '&&await body.inputValue()==='Preserve input'&&await year.inputValue()==='0',{locale,create,titleState});
    check('出力.不正時書込なし',await page.evaluate(()=>window.stats.writes.length)===0,{locale,create,titleState});
    await title.fill('Correct title');check('出力.修正後解除',!(await associated(title)).invalid,{locale,create,field:'title'});
    await year.fill('1.5');const beforeYear=await page.evaluate(()=>window.stats.writes.length);await submit.click();await page.waitForTimeout(100);
    const y=await associated(year);check('出力.整数欄特定',y.invalid&&y.focused&&y.text.includes(locale==='ja'?'整数':'integer'),{locale,create,y});
    check('出力.入力保持',y.value==='1.5'&&await title.inputValue()==='Correct title'&&await body.inputValue()==='Preserve input',{locale,create,y});
    check('出力.不正時書込なし',await page.evaluate(()=>window.stats.writes.length)===beforeYear,{locale,create,y});
    await year.fill('-2');check('出力.修正後解除',!(await associated(year)).invalid,{locale,create,field:'year'});
    if(!create){
      const date=page.locator('.publication-editor input[type="datetime-local"]'),apply=page.locator('.publication-editor button').last();
      await date.fill('1960-01-01T00:00');const before=await page.evaluate(()=>window.stats.writes.length);await apply.click();await page.waitForTimeout(100);
      const d=await associated(date);check('出力.日時欄特定',d.invalid&&d.focused&&d.text.includes(locale==='ja'?'日時':'date'),{locale,d});
      check('出力.入力保持',d.value.startsWith('1960-')&&await title.inputValue()==='Correct title'&&await body.inputValue()==='Preserve input',{locale,d});
      check('出力.不正時書込なし',await page.evaluate(()=>window.stats.writes.length)===before,{locale,d});
      await date.fill('2027-01-01T00:00');check('出力.修正後解除',!(await associated(date)).invalid,{locale,field:'date'});
      await apply.click();await page.waitForTimeout(100);const writes=await page.evaluate(()=>window.stats.writes);check('出力.修正後解除',writes.length===before+1&&writes.at(-1).body.publicSince===Date.UTC(2026,11,31,15),{locale,writes});
    }
   }
   const root='/admin/series/'+ids.series;
   await page.evaluate(f=>window.mountStudio(f),{locale,series:ids.series,nodeId:ids.chapter,kind:'chapter',create:false,path:root+'/stories/chapters/'+ids.chapter+'/edit',tagApi:`/api/admin/series/${ids.series}/masters/tags`,catalog:[],nodes,newId:uid(90)});
   const manuscript=page.locator('.studio-editor > form textarea.manuscript-body');await manuscript.waitFor({timeout:5000}).catch(async e=>{throw Error(String(e)+'; page errors='+JSON.stringify(errors)+'; body='+ (await page.locator('body').innerText()).slice(0,500));});
   const chapterTitle=page.locator('.studio-editor > form input[required][data-field="title"]');await chapterTitle.fill('   ');await manuscript.fill('Unsaved manuscript');await page.waitForTimeout(1800);
   const ct=await associated(chapterTitle);check('出力.必須欄特定',ct.invalid&&ct.text.includes(locale==='ja'?'章の題名':'Chapter title')&&!ct.focused,{locale,ct});
   check('出力.入力保持',ct.value==='   '&&await manuscript.inputValue()==='Unsaved manuscript',{locale,ct});check('出力.不正時書込なし',await page.evaluate(()=>window.stats.writes.length)===0,{locale,ct});
  }
  assert.deepEqual(errors,[]);return {output:result};
 }finally{await browser.close();}
}
