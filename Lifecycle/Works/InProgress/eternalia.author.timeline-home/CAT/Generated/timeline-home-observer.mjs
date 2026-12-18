/** Real Vue page/grid and route builder, isolated author snapshot transport. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {parse,compileScript,compileTemplate} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app');
const globals=`import {ref,computed,watch,onMounted,onBeforeUnmount,shallowRef,unref,reactive,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useHead=()=>{};
const useRoute=()=>({params:{id:'s'}});
const navigateTo=async(path,options)=>{window.navigations.push({path,options});};
const gridPaths=["/api/admin/grid/periodization?seriesId=s","/api/admin/grid/event?seriesId=s"];
const useFetch=async (url)=>{const path=unref(url);const get=()=>{window.reads?.push(path);if(path==='/api/auth/me')return {authenticated:true};if(!gridPaths.includes(path))throw Error('unexpected useFetch '+path);return window.nodes;};const data=ref(get());return {data,pending:ref(false),error:ref(null),refresh:async()=>{data.value=get();}};};
const $fetch=async(path,options)=>{if(options?.method&&options.method!=='GET'){window.writes?.push(path);throw Error('unexpected write');}window.reads?.push(path);if(path==='/api/admin/series/s/masters/tags'&&Array.isArray(window.tags))return window.tags;throw Error('unexpected request '+path);};
$fetch.raw=async path=>{window.reads?.push(path);if(!gridPaths.includes(path))throw Error('unexpected grid request '+path);return {_data:window.nodes,headers:new Headers({'X-Eternalia-Server-Time':'1000'})};};`;
const entry=`import {createApp,h,Suspense,ref} from 'vue';
import PageFrame from '~/components/PageFrame.vue';
import PageTitle from '~/components/PageTitle.vue';
import TopicPath from '~/components/TopicPath.vue';
import ReaderPanel from '~/components/ReaderPanel.vue';
import Home from '~/pages/admin/series/[id]/timeline/index.vue';
import Periods from '~/pages/admin/series/[id]/timeline/periods/index.vue';
import Events from '~/pages/admin/series/[id]/timeline/events/index.vue';
import Grid from '~/components/AdminNodeGrid.vue';
const kind=ref('home');window.switchGrid=value=>kind.value=value;
const pages={home:Home,periods:Periods,events:Events};
const root=createApp({setup(){return ()=>h(Suspense,{key:kind.value},{default:()=>h(pages[kind.value])})}});
root.component('AdminNodeGrid',Grid);
root.component('ReaderPanel',ReaderPanel);root.component('PageFrame',PageFrame);root.component('PageTitle',PageTitle);root.component('TopicPath',TopicPath);
root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.mount('#root');`;
async function bundle(){const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-timeline-home-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-timeline-home',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);if(!descriptor.script&&!descriptor.scriptSetup){const tpl=compileTemplate({source:descriptor.template.content,filename:a.path,id:a.path});assert.deepEqual(tpl.errors,[]);return {contents:tpl.code+'\nexport default {render};',loader:'js',resolveDir:resolve(a.path,'..')};}const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});return result.outputFiles[0].text;}
const make=(id,kind,parentId,title,order,details={})=>({id,kind,parentId,draft:{title,body:'',details},order,revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
const fixture=[make('s','series',null,'Own series',0),make('foreign','series',null,'Foreign series',0),make('pa','periodization','s','Period A',0,{relativeYears:'-10'}),make('pb','periodization','s','Period B',1,{relativeYears:'0',timelineBase:'true'}),make('pf','periodization','foreign','Foreign period',0,{relativeYears:'0',timelineBase:'true'}),make('ea','event','pa','Event A',0,{year:'0'}),make('eb','event','pb','Event B',1,{year:'-5'}),make('ef','event','pf','Foreign event',0,{year:'1'})];
export async function observeHome(action){const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],writes=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.url());});
 await page.route('http://fixture.invalid/',r=>r.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));await page.goto('http://fixture.invalid/');
 await page.evaluate(nodes=>{window.nodes=nodes;window.reads=[];window.writes=[];window.navigations=[];},fixture);
 await page.addScriptTag({content:await bundle()});await page.locator('#root > div').waitFor({state:'attached'});
 const root='/admin/series/s/timeline',home=await page.evaluate(()=>window.navigations),entryOk=home.length===1&&home[0].path===root+'/periods'&&home[0].options?.replace===true;
 const table=page.locator('.admin-node-grid'),rowNames=()=>table.locator('tbody th[scope="row"]').allTextContents(),headers=()=>table.locator('thead th').allTextContents();
 async function open(kind,heading){await page.evaluate(kind=>window.switchGrid(kind),kind);await page.getByRole('heading',{name:heading,exact:true}).waitFor();await table.locator('tbody tr').first().waitFor();}
 async function tabState(active){const nav=page.locator('nav[aria-label="timeline"]');return await nav.count()===1&&await nav.locator('a[href="'+root+'/periods"]').count()===1&&await nav.locator('a[href="'+root+'/events"]').count()===1&&await nav.locator('a[aria-current="page"]').count()===1&&await nav.locator('a[aria-current="page"]').getAttribute('href')===root+'/'+active;}
 const hasLink=async path=>await page.locator('#root a[href="'+path+'"]').count()===1;
 await open('periods','studioKindPeriodization');const periodTabs=await tabState('periods'),periodRows=await rowNames(),periodHeaders=await headers(),pIdx=periodHeaders.indexOf('Period B — readerTimelineBaseYear (readerPeriodZeroLabel)'),pCells=await table.locator('tbody tr').nth(0).locator('th,td').allTextContents(),p2Cells=await table.locator('tbody tr').nth(1).locator('th,td').allTextContents();
 async function snapshot() {
   assert.ok(entryOk);
   assert.deepEqual(errors, []);
   const active = await page.locator('nav[aria-label="timeline"] a[aria-current="page"]').getAttribute('href');
   const links = await page.locator('.grid-create a[href*="/create/"]').evaluateAll(items => items.map(a => a.getAttribute('href')));
   assert.ok(links.length <= 1);
   assert.deepEqual(writes, []);
   assert.deepEqual(await page.evaluate(() => window.writes), []);
   return {
     '出力.一覧': active === root+'/periods' ? '年代区分' : active === root+'/events' ? '出来事' : '不明',
     '出力.追加先': !links.length ? 'なし' : links[0] === '/admin/series/s/create/periodization/s' ? 'シリーズ'
       : links[0] === '/admin/series/s/create/event/pb' ? '指定区分' : '別の親',
   };
 }
 const periodOk=JSON.stringify(periodRows)===JSON.stringify(['Period A','Period B'])&&pIdx>=0&&pCells[pIdx]==='-10'&&p2Cells[pIdx]==='0'&&!periodHeaders.includes('readerTimelineLocalYear')&&await page.locator('[data-parent-filter]').count()===0&&await hasLink('/admin/series/s/create/periodization/s')&&await hasLink(root+'/periods/pa/edit');
 if (action === '年表を開く') { assert.ok(periodOk && periodTabs); return await snapshot(); }
 await open('events','event');const eventTabs=await tabState('events'),eventRows=await rowNames(),eventHeaders=await headers(),local=eventHeaders.indexOf('readerTimelineLocalYear'),common=eventHeaders.indexOf('Period B — readerTimelineBaseYear'),eventCells=await table.locator('tbody tr').nth(0).locator('th,td').allTextContents();
 const allOk=JSON.stringify(eventRows)===JSON.stringify(['Event A','Event B'])&&local>=0&&common>=0&&eventCells[local]==='0'&&eventCells[common]==='-10'&&!eventHeaders.includes('Period B — readerTimelineBaseYear (readerPeriodZeroLabel)')&&await page.locator('.grid-create a').count()===0&&await hasLink(root+'/events/ea/edit');
 if (action === '出来事に切替') { assert.ok(allOk && eventTabs); return await snapshot(); }
 const filter=page.locator('[data-parent-filter="periodization"]');await filter.selectOption('pb');const filtered=await rowNames(),filteredHeaders=await headers(),bCells=await table.locator('tbody tr').nth(0).locator('th,td').allTextContents();const filterOk=JSON.stringify(filtered)===JSON.stringify(['Event B'])&&bCells[filteredHeaders.indexOf('readerTimelineLocalYear')]==='-5'&&bCells[filteredHeaders.indexOf('Period B — readerTimelineBaseYear')]==='-5'&&await hasLink('/admin/series/s/create/event/pb');
 if (action === '区分で絞込') { assert.ok(filterOk && eventTabs); return await snapshot(); }
 const transport=await page.evaluate(()=>({reads:window.reads,writes:window.writes}));const result={'出力.直接一覧入口':entryOk,'出力.年代区分一覧':periodOk,'出力.出来事一覧':allOk&&filterOk,'出力.一覧切替':periodTabs&&eventTabs,'出力.書込みなし':writes.length===0&&transport.writes.length===0&&transport.reads.every(p=>['/api/auth/me','/api/admin/grid/periodization?seriesId=s','/api/admin/grid/event?seriesId=s'].includes(p))};console.log('timeline-home actual',JSON.stringify({result,home,periodRows,eventRows,filtered,periodTabs,eventTabs,transport}));assert.deepEqual(errors,[]);return result;
 }finally{await browser.close();}}
