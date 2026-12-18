/** Actual AdminNodeGrid SFC in Chromium; mocked Nuxt auth and library reads. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {parse,compileScript,compileTemplate} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app');
const globals=`import {ref,computed,watch,onMounted,onBeforeUnmount,shallowRef,unref,reactive,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useHead=()=>{};

const gridPaths=["/api/admin/grid/periodization?seriesId=s","/api/admin/grid/event?seriesId=s"];
const useFetch=async (url)=>{const path=unref(url);const get=()=>{window.reads?.push(path);if(path==='/api/auth/me')return {authenticated:true};if(!gridPaths.includes(path))throw Error('unexpected useFetch '+path);return window.fixture.nodes;};const data=ref(get());return {data,pending:ref(false),error:ref(null),refresh:async()=>{data.value=get();}};};
const $fetch=async(path,options)=>{if(options?.method&&options.method!=='GET'){window.writes?.push(path);throw Error('unexpected write');}window.reads?.push(path);if(path==='/api/admin/series/s/masters/tags'&&Array.isArray(window.tags))return window.tags;throw Error('unexpected request '+path);};
$fetch.raw=async path=>{window.reads?.push(path);if(!gridPaths.includes(path))throw Error('unexpected grid request '+path);return {_data:window.fixture.nodes,headers:new Headers({'X-Eternalia-Server-Time':'1000'})};};`;
const entry=`import {createApp,h,Suspense} from 'vue';
import PageFrame from '~/components/PageFrame.vue';
import PageTitle from '~/components/PageTitle.vue';
import TopicPath from '~/components/TopicPath.vue';
import ReaderPanel from '~/components/ReaderPanel.vue';
import Grid from './components/AdminNodeGrid.vue';
window.mountGrid=f=>{window.fixture=f;
 const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}},link={props:['to'],setup(p,ctx){return ()=>h('a',{href:p.to},ctx.slots.default?.());}};
 const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Grid,{seriesId:'s',kind:f.kind,title:'Grid'})});}});
 root.component('ReaderPanel',ReaderPanel);root.component('PageFrame',PageFrame);root.component('PageTitle',PageTitle);root.component('TopicPath',TopicPath);root.component('NuxtLink',link);root.mount('#root');};`;
let cache;
async function bundle(){if(cache)return cache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-grid-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-grid',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);if(!descriptor.script&&!descriptor.scriptSetup){const tpl=compileTemplate({source:descriptor.template.content,filename:a.path,id:a.path});assert.deepEqual(tpl.errors,[]);return {contents:tpl.code+'\nexport default {render};',loader:'js',resolveDir:resolve(a.path,'..')};}return {contents:globals+'\n'+compileScript(descriptor,{id:a.path,inlineTemplate:true}).content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});cache=result.outputFiles[0].text;return cache;}
const node=(id,kind,parentId,order,title,details={},publishedDetails=details)=>({id,kind,parentId,order,draft:{title,body:'',details},published:{value:{title,body:'',details:publishedDetails},parentId,sourceRevision:1,publishedAt:1},revision:2,isPublic:true,publicSince:1,updatedAt:1});
const s=node('s','series',null,0,'World'),outside=node('other','series',null,1,'Other'),a=node('a','periodization','s',1,'A',{relativeYears:'100'},{relativeYears:'-1000'}),b=node('b','periodization','s',2,'B',{relativeYears:'-20'}),c=node('c','periodization','s',3,'C',{relativeYears:'0',timelineBase:'true'}),d=node('d','periodization','other',1,'D',{relativeYears:'0',timelineBase:'true'});
const e=(id,p,o,y,pub=y)=>node(id,'event',p,o,id,y===undefined?{}:{year:y},pub===undefined?{}:{year:pub});
const nodes=[s,outside,c,b,a,d,e('negative','a',1,'-5','300'),e('zero','c',2,'0'),e('unknown','b',3,'7'),e('unset','a',4,undefined),e('outside','d',1,'10')];
const missing='readerRefYearUnavailable';
const admin='/admin/series/s', route=(kind,id)=>admin+'/timeline/'+(kind==='event'?'events':'periods')+'/'+id+'/edit';
function fixture(condition){const period=condition==='年代区分',filter=condition==='区分選択';const kind=period?'periodization':'event';const titles=period?['A','B','C']:filter?['negative','unset']:['negative','zero','unknown','unset'];return {nodes,kind,titles,filter,yearHeads:period?['C — readerTimelineBaseYear (readerPeriodZeroLabel)']:['readerTimelineLocalYear','C — readerTimelineBaseYear'],years:period?[['100'],['-20'],['0']]:filter?[['-5','95'],[missing,missing]]:[['-5','95'],['0','0'],['7','-13'],[missing,missing]],parents:period||filter?[]:['A','C','B','A'],create:period?admin+'/create/periodization/s':filter?admin+'/create/event/a':null,links:(period?['a','b','c']:titles).map(id=>route(kind,id))};}
export async function observeGrid(condition){const f=fixture(condition),browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.setContent('<div id="root"></div>');await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountGrid(f),f);await page.locator('.admin-node-grid').waitFor({timeout:5000}).catch(async e=>{throw Error(JSON.stringify({error:String(e),pageErrors:errors,body:await page.locator('body').innerText()}))});if(f.filter)await page.locator('[data-parent-filter=periodization]').selectOption('a');
 const actual=await page.evaluate(()=>{const table=document.querySelector('.admin-node-grid'),heads=Array.from(table.querySelectorAll('thead th')).map(x=>x.textContent.trim()),rows=Array.from(table.querySelectorAll('tbody tr'));const indexes=heads.map((h,i)=>(['readerPeriodZeroCommonYear','readerTimelineLocalYear','readerCommonYear'].includes(h)||h.includes('readerTimelineBaseYear'))?i:-1).filter(i=>i>=0),parent=heads.indexOf('readerKindPeriodization');return{yearHeads:indexes.map(i=>heads[i]),years:rows.map(row=>indexes.map(i=>row.children[i]?.textContent.trim())),titles:rows.map(row=>row.querySelector('th[scope=row]').textContent.trim()),parents:parent<0?[]:rows.map(row=>row.children[parent].textContent.trim()),create:document.querySelector('.grid-create a')?.getAttribute('href')??null,links:rows.map(row=>row.querySelector('td:last-child a')?.getAttribute('href'))};});assert.deepEqual(errors,[]);
 console.log('CAT grid observation '+JSON.stringify({condition,actual}));
 assert.deepEqual(actual.yearHeads, f.yearHeads);
 assert.deepEqual(actual.years, f.years);
 assert.deepEqual(actual.titles, f.titles);
 assert.deepEqual(actual.parents, f.parents);
 assert.equal(actual.create, f.create);
 assert.deepEqual(actual.links, f.links);
 return {actual,output:{
   '出力.年列数':actual.yearHeads.length,
   '出力.一覧行数':actual.titles.length,
   '出力.追加先':actual.create === null ? '未指定' : actual.create.endsWith('/periodization/s') ? 'シリーズ' : '選択区分',
   '出力.未設定行あり':actual.years.some(row => row.includes(missing)),
 }};
 }finally{await browser.close();}}
