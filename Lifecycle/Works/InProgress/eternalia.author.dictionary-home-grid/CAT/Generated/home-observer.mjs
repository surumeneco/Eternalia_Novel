/** Real Vue page/grid and route builder, isolated author snapshot transport. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {parse,compileScript} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app');
const globals=`import {ref,computed,watch,onMounted} from 'vue';
const useRoute=()=>({params:{id:'s'}});
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useFetch=async path=>{window.reads.push(path);return {data:ref(path==='/api/auth/me'?{authenticated:true}:window.nodes),pending:ref(false),error:ref(null),refresh:async()=>{}}};`;
const entry=`import {createApp,h,Suspense} from 'vue';
import Home from '~/pages/admin/series/[id]/dictionaries/index.vue';
import Grid from '~/components/AdminNodeGrid.vue';
import {adminGridPath,adminEditPath} from '~/utils/admin-node-route';
window.routes={grid:adminGridPath('s','language'),edit:adminEditPath('s','language','l1')};
const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Home)})}});
root.component('AdminNodeGrid',Grid);root.component('ReaderPanel',{setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}});
root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.mount('#root');`;
async function bundle(){const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-dictionary-home-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-dictionary-home',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});return result.outputFiles[0].text;}
const make=(id,kind,parentId,title,order,details={})=>({id,kind,parentId,draft:{title,body:'',details},order,revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
export async function observeHome(){const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],writes=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.url())});
 await page.route('http://fixture.invalid/',r=>r.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));await page.goto('http://fixture.invalid/');
 await page.evaluate(nodes=>{window.nodes=nodes;window.reads=[]},[make('s','series',null,'Own series',0),make('other','series',null,'Foreign series',0),make('l2','language','s','Second',2),make('l1','language','s','First',1,{usagePeriod:'Ancient era'}),make('foreign','language','other','Foreign',0)]);
 await page.addScriptTag({content:await bundle()});await page.locator('#root h1').waitFor();
 const table=page.locator('.admin-node-grid');let rows=[],period=false,links=false;
 if(await table.count()){
  await table.locator('tbody tr').first().waitFor();rows=await table.locator('tbody th[scope="row"]').allTextContents();
  const headers=await table.locator('thead th').allTextContents();const i=headers.indexOf('languageUsagePeriod');
  if(i>=0){const a=await table.locator('tbody tr').nth(0).locator('th,td').allTextContents(),b=await table.locator('tbody tr').nth(1).locator('th,td').allTextContents();period=a[i]==='Ancient era'&&b[i]==='pubUnset';}
 }
 const hrefs=await page.locator('#root a').evaluateAll(a=>a.map(e=>e.getAttribute('href'))),r=await page.evaluate(()=>({routes:window.routes,reads:window.reads}));
 links=r.routes.grid==='/admin/series/s/dictionaries'&&r.routes.edit==='/admin/series/s/dictionaries/languages/l1/edit'&&['/admin/series/s/create/language/s','/admin/series/s/dictionaries/languages/l1/edit','/admin/series/s/dictionaries/languages/l2/edit','/admin/series/s/dictionaries/words','/admin/series/s/dictionaries/grammar'].every(h=>hrefs.includes(h))&&!hrefs.includes('/admin/series/s/dictionaries/languages');
 const result={'出力.言語一覧適合':JSON.stringify(rows)===JSON.stringify(['First','Second'])&&await page.locator('#root select').count()===0,'出力.使用時期適合':period,'出力.正規導線適合':links,'出力.書込みなし':writes.length===0&&r.reads.every(p=>p==='/api/auth/me'||p==='/api/admin/nodes')};
 console.log('dictionary-home actual',JSON.stringify({result,rows,hrefs,reads:r.reads}));assert.deepEqual(errors,[]);return result;
 }finally{await browser.close();}}
