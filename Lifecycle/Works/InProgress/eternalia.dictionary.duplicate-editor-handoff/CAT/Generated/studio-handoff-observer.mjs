/** Actual Studio/WordMeaningsEditor Vue SFCs. Nuxt autoimports, author API and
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
import WordMeaningsEditor from '~/components/WordMeaningsEditor.vue';
window.mountStudio=f=>{
 window.states={};window.guards=[];window.stats={writes:[],reads:0,confirmations:0,nav:[],pending:0};
 const current=ref(f.sourcePath);window.route=reactive({path:f.sourcePath,fullPath:f.sourcePath,query:{},params:{}});
 window.api=async(path,options)=>{
  window.stats.pending++;
  try {
   if(path==='/api/admin/nodes'&&!options?.method){
    window.stats.reads++;
    if(window.stats.writes.length && f.condition==='対象欠落')return structuredClone(f.nodes.filter(n=>n.id!==f.target));
    if(window.stats.writes.length && f.condition==='再取得失敗' && current.value===f.targetPath)throw {statusCode:503};
    return structuredClone(f.nodes);
   }
   if(path.startsWith('/api/admin/nodes')&&options?.method){window.stats.writes.push({path,method:options.method,body:structuredClone(JSON.parse(JSON.stringify(options.body)))});throw {statusCode:409,data:{code:'duplicate-spelling',existingWordId:f.target,message:'collision'}};}
   throw Error('unexpected API '+path);
  }finally{window.stats.pending--;}
 };
 window.navigate=async(path)=>{
  window.stats.nav.push(path);
  if(f.condition==='遷移拒否'&&path===f.targetPath)return false;
  const from={path:current.value,fullPath:current.value};const to={path,fullPath:path};
  for(const fn of [...window.guards])if(await fn(to,from)===false)return false;
  window.guards=[];window.route.path=path;window.route.fullPath=path;current.value=path;
  await nextTick();return undefined;
 };
 const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}}, empty={setup(){return ()=>null;}};
 const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Studio,{key:current.value,...(current.value===f.sourcePath&&f.route==='新規'?{canonicalCreate:{seriesId:f.series,parentId:f.language,kind:'word'}}:{canonicalTarget:{seriesId:f.series,nodeId:current.value===f.targetPath?f.target:f.source,kind:'word'}})})});}});
 root.component('ReaderPanel',pass);root.component('TopicPath',empty);root.component('NuxtLink',pass);root.component('AuthorReferencePanel',empty);root.component('RichContent',empty);root.component('WordMeaningsEditor',WordMeaningsEditor);
 root.mount('#root');
};`;
let bundleCache;
async function bundle(){if(bundleCache)return bundleCache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-studio-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-studio',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 b.onLoad({filter:/useDuplicateWordHandoff\.ts$/},async a=>({contents:globals+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')}));
 }}]});bundleCache=result.outputFiles[0].text;return bundleCache;}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const meaning=(n,pos,origins=[])=>({id:uid(n),partOfSpeechId:pos,definition:'definition-'+n,etymologies:origins});
function fixture(route,condition){const series=uid(1),language=uid(2),target=uid(3),source=uid(4),noun=uid(5),verb=uid(6),adj=uid(7),reference=uid(8);const sourceMeanings=[meaning(40,verb,[{id:uid(401),languageId:language,wordId:reference,note:'source etymology'}]),meaning(41,noun,[{id:uid(402),note:'independent origin'}]),meaning(42,adj)];
 const targetMeanings=condition==='上限超過'?Array.from({length:30},(_,i)=>meaning(i+100,noun)):[meaning(10,noun),meaning(11,verb),meaning(12,noun)];
 const item=(id,kind,parentId,title,details={})=>({id,kind,parentId,order:0,draft:{title,body:'',details},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
 const targetNode=item(target,'word',language,'Y',{meanings:JSON.stringify(targetMeanings)});targetNode.published={value:{...targetNode.draft,title:'X'},sourceRevision:1,publishedAt:1};
 const nodes=[item(series,'series',null,'series'),item(language,'language',series,'language',{wordClasses:JSON.stringify([{id:noun,name:'noun',description:''},{id:verb,name:'verb',description:''},{id:adj,name:'adjective',description:''}])}),targetNode,item(source,'word',language,'source',{meanings:JSON.stringify(sourceMeanings)}),item(reference,'word',language,'reference')];
 return {route,condition,series,language,target,source,noun,verb,adj,reference,sourceMeanings,targetMeanings,nodes,targetPath:`/admin/series/${series}/dictionaries/words/${target}/edit`,sourcePath:route==='新規'?`/admin/series/${series}/create/word/${language}`:`/admin/series/${series}/dictionaries/words/${source}/edit`};}
const project=m=>({pos:m.partOfSpeechId,definition:m.definition,origins:m.etymologies.map(o=>({language:o.languageId??'',word:o.wordId??'',note:o.note}))});
async function readMeanings(page){return page.locator('.word-meanings > section.word-meaning').evaluateAll(rows=>rows.map(row=>({pos:row.querySelector('select').value,definition:row.querySelector('textarea').value,origins:[...row.querySelectorAll('.word-origin')].map(o=>({language:o.querySelectorAll('select')[0].value,word:o.querySelectorAll('select')[1].value,note:o.querySelector('textarea').value}))})));}
export async function observeStudioHandoff(route,condition){const f=fixture(route,condition);const browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.setContent('<!doctype html><html><body><div id="root"></div></body></html>');
 // The isolated about:blank document is not a secure origin. Provide only the
 // standard UUID generator needed by this fixture, not a network substitute.
 await page.evaluate(()=>{if(!crypto.randomUUID){let id=100000;Object.defineProperty(crypto,'randomUUID',{value:()=>`00000000-0000-4000-8000-${String(id++).padStart(12,'0')}`});}});await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountStudio(f),f);
 if(route==='新規'){
  await page.locator('form.create-form').waitFor({timeout:5000});await page.getByRole('textbox',{name:'studioTitleLabel'}).fill('X');await page.getByRole('combobox',{name:'studioWordCreatePartOfSpeech'}).selectOption(f.noun);await page.getByRole('textbox',{name:'studioWordCreateDefinition'}).fill('new definition');await page.getByRole('checkbox',{name:'studioWordInitialVisibility'}).uncheck();await page.getByRole('button',{name:'studioCreate',exact:true}).click();
 }else{
  await page.getByRole('heading',{name:'word：source'}).waitFor({timeout:5000});await page.getByRole('textbox',{name:'studioNameHeading'}).fill('X');await page.locator('.word-meaning').first().getByRole('textbox',{name:'wordDefinition'}).fill('edited verb');await page.getByRole('button',{name:'studioSaveDraft',exact:true}).click();
 }
 await page.waitForFunction(()=>window.stats.writes.length>0&&window.stats.pending===0,{timeout:5000});await page.waitForTimeout(250);
 const stats=await page.evaluate(()=>({route:window.route.path,...window.stats}));const screen=stats.route===f.targetPath?'衝突先':stats.route===f.sourcePath?'元入力':'その他';
 const expectedSource=f.sourceMeanings.map(project);expectedSource[0].definition='edited verb';
 const expectedTarget=route==='新規'?[...f.targetMeanings.map(project),{pos:f.noun,definition:'new definition',origins:[]}]:[project(f.targetMeanings[0]),project(f.targetMeanings[1]),expectedSource[0],project(f.targetMeanings[2]),expectedSource[1],expectedSource[2]];
 let sourceRetained=false,targetExact=false;
 if(screen==='元入力'){
  if(route==='新規'&&await page.locator('form.create-form').count())sourceRetained=await page.getByRole('textbox',{name:'studioTitleLabel'}).inputValue()==='X'&&await page.getByRole('combobox',{name:'studioWordCreatePartOfSpeech'}).inputValue()===f.noun&&await page.getByRole('textbox',{name:'studioWordCreateDefinition'}).inputValue()==='new definition'&&!(await page.getByRole('checkbox',{name:'studioWordInitialVisibility'}).isChecked());
  else if(route==='改名'&&await page.getByRole('textbox',{name:'studioNameHeading'}).count())sourceRetained=await page.getByRole('textbox',{name:'studioNameHeading'}).inputValue()==='X'&&isDeepStrictEqual(await readMeanings(page),expectedSource);
 }
 if(screen==='衝突先'&&await page.getByRole('textbox',{name:'studioNameHeading'}).count())targetExact=await page.getByRole('textbox',{name:'studioNameHeading'}).inputValue()==='Y'&&isDeepStrictEqual(await readMeanings(page),expectedTarget);
 const alertText=(await page.locator('[role="alert"], [role="status"]').allTextContents()).join('\n');
 const success=/studioWordDuplicateRedirect|studioWordDuplicateRenameRedirect|studioCreated|studioDraftSaved/.test(alertText);
 assert.deepEqual(errors,[],'actual component runtime errors');
 return {output:{'出力.画面':screen,'出力.意味内容一致':targetExact,'出力.元入力保持':sourceRetained,'出力.成功表示':success,'出力.追加書込なし':stats.writes.length===1&&stats.writes[0].method===(route==='新規'?'POST':'PATCH')},stats,alertText};
 }finally{await browser.close();}}
