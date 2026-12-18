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

const gridPaths=["/api/admin/grid/tip?seriesId=s","/api/admin/grid/category?seriesId=s"];
const useFetch=async (url)=>{const path=unref(url);const get=()=>{window.reads?.push(path);if(path==='/api/auth/me')return {authenticated:true};if(!gridPaths.includes(path))throw Error('unexpected useFetch '+path);return window.nodes;};const data=ref(get());return {data,pending:ref(false),error:ref(null),refresh:async()=>{data.value=get();}};};
const $fetch=async(path,options)=>{if(options?.method&&options.method!=='GET'){window.writes?.push(path);throw Error('unexpected write');}window.reads?.push(path);if(path==='/api/admin/series/s/masters/tags'&&Array.isArray(window.tags))return window.tags;throw Error('unexpected request '+path);};
$fetch.raw=async path=>{window.reads?.push(path);if(!gridPaths.includes(path))throw Error('unexpected grid request '+path);return {_data:window.nodes,headers:new Headers(window.clockUnavailable?{}:{'X-Eternalia-Server-Time':'1000'})};};`;
const entry=`import {createApp,h,Suspense,ref} from 'vue';
import PageFrame from '~/components/PageFrame.vue';
import PageTitle from '~/components/PageTitle.vue';
import TopicPath from '~/components/TopicPath.vue';
import ReaderPanel from '~/components/ReaderPanel.vue';
import Grid from '~/components/AdminNodeGrid.vue';
const kind=ref('tip');window.switchGrid=value=>kind.value=value;
const root=createApp({setup(){return ()=>h(Suspense,{key:kind.value},{default:()=>h(Grid,{seriesId:'s',kind:kind.value,title:kind.value})})}});
root.component('ReaderPanel',ReaderPanel);root.component('PageFrame',PageFrame);root.component('PageTitle',PageTitle);root.component('TopicPath',TopicPath);
root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.mount('#root');`;
async function bundle(){const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-grid-publication-status-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-grid-publication-status',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);if(!descriptor.script&&!descriptor.scriptSetup){const tpl=compileTemplate({source:descriptor.template.content,filename:a.path,id:a.path});assert.deepEqual(tpl.errors,[]);return {contents:tpl.code+'\nexport default {render};',loader:'js',resolveDir:resolve(a.path,'..')};}const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});return result.outputFiles[0].text;}
function make(id,kind,parentId,title,{snapshot=true,visible=true,start=1000,publishedParent=parentId}={}) {
 const draft={title,body:'',details:{}};
 return {id,kind,parentId,draft,order:0,revision:1,published:snapshot?{value:structuredClone(draft),sourceRevision:1,publishedAt:500,parentId:publishedParent,order:0}:null,isPublic:visible,publicSince:start,updatedAt:1};
}
const fixture=[make('s','series',null,'World'),make('open','category','s','Open category'),make('hidden','category','s','Hidden category',{visible:false}),
 make('no-snapshot','tip','open','No snapshot',{snapshot:false}),make('private','tip','open','Private item',{visible:false}),make('unset','tip','open','Unset date',{start:null}),
 make('blocked','tip','hidden','Blocked item'),make('future','tip','open','Future item',{start:4102444800000}),make('visible','tip','open','Visible item'),
 make('moved','tip','open','Moved item',{publishedParent:'hidden'}),make('soon','tip','open','Soon item',{start:11000})];
export async function observeStatus(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:844}}),errors=[],writes=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.url());});
  await page.route('http://fixture.invalid/',r=>r.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));
  await page.goto('http://fixture.invalid/');
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await page.evaluate(nodes=>{window.nodes=nodes;window.tags=[];window.reads=[];window.writes=[];},fixture);
  await page.addScriptTag({content:await bundle()});
  const table=page.locator('.admin-node-grid');
  const row=title=>table.locator('tbody tr').filter({has:page.getByRole('rowheader',{name:title,exact:true})});
  const cell=async(title,key)=>{const headers=await table.locator('thead th').allTextContents();const i=headers.indexOf(key);if(i<0||await row(title).count()!==1)return null;return (await row(title).locator('th,td').allTextContents())[i]?.trim()??null;};
  await row('Visible item').waitFor();
  if(await table.getByRole('columnheader',{name:'gridEffectiveStatus',exact:true}).count()) {
    await page.getByRole('cell',{name:'pubVisible',exact:true}).first().waitFor();
  }
  const titles=['No snapshot','Private item','Unset date','Blocked item','Future item','Visible item','Moved item'];
  const values=Object.fromEntries(await Promise.all(titles.map(async title=>[title,await cell(title,'gridEffectiveStatus')])));
  const self=await cell('Blocked item','pubSelfLabel'), snapshot=await cell('Blocked item','pubSnapshotLabel');
  const soonBefore=await cell('Soon item','gridEffectiveStatus');
  await page.clock.runFor(12000);
  const soonAfter=await cell('Soon item','gridEffectiveStatus');
  await page.evaluate(()=>{window.clockUnavailable=true;window.switchGrid('category');});
  await page.getByRole('heading',{name:'category',exact:true}).waitFor();
  await page.locator('.error-text').filter({hasText:'gridLoadError'}).waitFor();
  const unavailable=await page.getByRole('cell',{name:'pubVisible',exact:true}).count()===0;
  const transport=await page.evaluate(()=>({reads:window.reads,writes:window.writes}));
  const result={'出力.公開設定分離':self==='pubPublic'&&snapshot==='pubYes'&&values['Blocked item']?.startsWith('pubAncestorPrivate')===true,
    '出力.公開版なし':values['No snapshot']==='pubNoSnapshot','出力.自身非公開':values['Private item']==='pubSelfPrivate',
    '出力.日時未設定':values['Unset date']==='pubDateUnset','出力.祖先遮断':values['Blocked item']?.startsWith('pubAncestorPrivate')===true&&values['Blocked item'].includes('Hidden category'),
    '出力.公開予定':values['Future item']?.startsWith('pubPending')===true&&values['Future item'].includes('2100'),
    '出力.閲覧可能':values['Visible item']==='pubVisible','出力.公開所属':values['Moved item']?.startsWith('pubAncestorPrivate')===true&&values['Moved item'].includes('Hidden category'),
    '出力.書込みなし':writes.length===0&&transport.writes.length===0,
    '出力.期限再評価':soonBefore?.startsWith('pubPending')===true&&soonAfter==='pubVisible','出力.時刻未取得':unavailable};
  console.log('grid-publication-status actual',JSON.stringify({result,values,transport}));assert.deepEqual(errors,[]);return result;
 }finally{await browser.close();}
}
