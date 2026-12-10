/** Real Vue page/grid and route builder, isolated author snapshot transport. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {parse,compileScript} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app');
const globals=`import {ref,shallowRef,reactive,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useHead=()=>{};
const useRoute=()=>({params:{id:'s'}});\nconst navigateTo=async(path,options)=>{window.navigations.push({path,options});};\n
const resolvePath=path=>typeof path==='string'?path:typeof path==='function'?path():path.value;
const gridPath=path=>/^\\/api\\/admin\\/grid\\/(category|tip|word|periodization|event)\\?seriesId=s$/.test(path);
const reads=()=>window.reads??(window.reads=[]);
const writes=()=>window.writes??(window.writes=[]);
const fixtureNodes=()=>window.nodes??window.fixture.nodes;
const useFetch=async path=>{const url=resolvePath(path);const get=()=>{reads().push(url);if(url==='/api/auth/me')return {authenticated:true};if(!gridPath(url))throw Error('unexpected read '+url);return fixtureNodes();};const data=ref(get());return {data,pending:ref(false),error:ref(null),refresh:async()=>{data.value=get();},clear:()=>{}};};
const $fetch=async(path,options)=>{if(options?.method&&options.method!=='GET'){writes().push(path);throw Error('unexpected write');}reads().push(path);if(path==='/api/admin/series/s/masters/tags')return window.tags??[];throw Error('unexpected request '+path);};
$fetch.raw=async path=>{reads().push(path);if(!gridPath(path))throw Error('unexpected grid request '+path);return {_data:fixtureNodes(),headers:new Headers(window.clockUnavailable?{}:{'X-Eternalia-Server-Time':'1000'})};};`;
const entry=`import {createApp,h,Suspense,ref} from 'vue';
import Home from '~/pages/admin/series/[id]/timeline/index.vue';
import Periods from '~/pages/admin/series/[id]/timeline/periods/index.vue';
import Events from '~/pages/admin/series/[id]/timeline/events/index.vue';
import Grid from '~/components/AdminNodeGrid.vue';
import Frame from '~/components/PageFrame.vue';
import Title from '~/components/PageTitle.vue';
import Topic from '~/components/TopicPath.vue';
const kind=ref('home');window.switchGrid=value=>kind.value=value;
const pages={home:Home,periods:Periods,events:Events};
const root=createApp({setup(){return ()=>h(Suspense,{key:kind.value},{default:()=>h(pages[kind.value])})}});
root.component('AdminNodeGrid',Grid);
root.component('PageFrame',Frame);root.component('PageTitle',Title);root.component('TopicPath',Topic);root.component('ReaderPanel',{setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}});
root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.mount('#root');`;
async function bundle(){const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-timeline-home-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-timeline-home',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});return result.outputFiles[0].text;}
const make=(id,kind,parentId,title,order,details={})=>({id,kind,parentId,draft:{title,body:'',details},order,revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
const fixture=[make('s','series',null,'Own series',0),make('foreign','series',null,'Foreign series',0),make('pa','periodization','s','Period A',0,{relativeYears:'-10'}),make('pb','periodization','s','Period B',1,{relativeYears:'0'}),make('pf','periodization','foreign','Foreign period',0,{relativeYears:'100'}),make('ea','event','pa','Event A',0,{year:'0'}),make('eb','event','pb','Event B',1,{year:'-5'}),make('ef','event','pf','Foreign event',0,{year:'1'})];
export async function observeHome(){const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],writes=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.url());});
 await page.route('http://fixture.invalid/',r=>r.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));await page.goto('http://fixture.invalid/');
 await page.evaluate(nodes=>{window.nodes=nodes;window.reads=[];window.writes=[];window.navigations=[];},fixture);
 await page.addScriptTag({content:await bundle()});await page.locator('#root > div').waitFor({state:'attached'});
 const root='/admin/series/s/timeline',home=await page.evaluate(()=>window.navigations),entryOk=home.length===1&&home[0].path===root+'/periods'&&home[0].options?.replace===true;
 const table=page.locator('.admin-node-grid'),rowNames=()=>table.locator('tbody th[scope="row"]').allTextContents(),headers=()=>table.locator('thead th').allTextContents();
 async function open(kind,heading){await page.evaluate(kind=>window.switchGrid(kind),kind);await page.getByRole('heading',{name:heading,exact:true}).waitFor();await table.locator('tbody tr').first().waitFor();}
 async function tabState(active){const nav=page.locator('nav[aria-label="timeline"]');return await nav.count()===1&&await nav.locator('a[href="'+root+'/periods"]').count()===1&&await nav.locator('a[href="'+root+'/events"]').count()===1&&await nav.locator('a[aria-current="page"]').count()===1&&await nav.locator('a[aria-current="page"]').getAttribute('href')===root+'/'+active;}
 const hasLink=async path=>await page.locator('#root a[href="'+path+'"]').count()===1;
 await open('periods','studioKindPeriodization');const periodTabs=await tabState('periods'),periodRows=await rowNames(),periodHeaders=await headers(),pIdx=periodHeaders.indexOf('readerPeriodZeroCommonYear'),pCells=await table.locator('tbody tr').nth(0).locator('th,td').allTextContents(),p2Cells=await table.locator('tbody tr').nth(1).locator('th,td').allTextContents();
 const periodOk=JSON.stringify(periodRows)===JSON.stringify(['Period A','Period B'])&&pIdx>=0&&pCells[pIdx]==='-10'&&p2Cells[pIdx]==='0'&&!periodHeaders.includes('readerTimelineLocalYear')&&await page.locator('[data-parent-filter]').count()===0&&await hasLink('/admin/series/s/create/periodization/s')&&await hasLink(root+'/periods/pa/edit');
 await open('events','event');const eventTabs=await tabState('events'),eventRows=await rowNames(),eventHeaders=await headers(),local=eventHeaders.indexOf('readerTimelineLocalYear'),common=eventHeaders.indexOf('readerCommonYear'),eventCells=await table.locator('tbody tr').nth(0).locator('th,td').allTextContents();
 const allOk=JSON.stringify(eventRows)===JSON.stringify(['Event A','Event B'])&&local>=0&&common>=0&&eventCells[local]==='0'&&eventCells[common]==='-10'&&!eventHeaders.includes('readerPeriodZeroCommonYear')&&await page.locator('.grid-create a[href*="/create/"]').count()===0&&await hasLink(root+'/events/ea/edit');
 const filter=page.locator('[data-parent-filter="periodization"]');await filter.selectOption('pb');const filtered=await rowNames(),filteredHeaders=await headers(),bCells=await table.locator('tbody tr').nth(0).locator('th,td').allTextContents();const filterOk=JSON.stringify(filtered)===JSON.stringify(['Event B'])&&bCells[filteredHeaders.indexOf('readerTimelineLocalYear')]==='-5'&&bCells[filteredHeaders.indexOf('readerCommonYear')]==='-5'&&await hasLink('/admin/series/s/create/event/pb');
 const transport=await page.evaluate(()=>({reads:window.reads,writes:window.writes}));const result={'出力.直接一覧入口':entryOk,'出力.年代区分一覧':periodOk,'出力.出来事一覧':allOk&&filterOk,'出力.一覧切替':periodTabs&&eventTabs,'出力.書込みなし':writes.length===0&&transport.writes.length===0&&transport.reads.every(p=>p==='/api/auth/me'||p==='/api/admin/grid/periodization?seriesId=s'||p==='/api/admin/grid/event?seriesId=s')};console.log('timeline-home actual',JSON.stringify({result,home,periodRows,eventRows,filtered,periodTabs,eventTabs,transport}));assert.deepEqual(errors,[]);return result;
 }finally{await browser.close();}}
