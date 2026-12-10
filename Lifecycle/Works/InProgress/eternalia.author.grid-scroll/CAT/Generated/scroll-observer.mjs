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

const gridPaths=["/api/admin/grid/tip?seriesId=s"];
const useFetch=async (url)=>{const path=unref(url);const get=()=>{window.reads?.push(path);if(path==='/api/auth/me')return {authenticated:true};if(!gridPaths.includes(path))throw Error('unexpected useFetch '+path);return window.nodes;};const data=ref(get());return {data,pending:ref(false),error:ref(null),refresh:async()=>{data.value=get();}};};
const $fetch=async(path,options)=>{if(options?.method&&options.method!=='GET'){window.writes?.push(path);throw Error('unexpected write');}window.reads?.push(path);if(path==='/api/admin/series/s/masters/tags'&&Array.isArray(window.tags))return window.tags;throw Error('unexpected request '+path);};
$fetch.raw=async path=>{window.reads?.push(path);if(!gridPaths.includes(path))throw Error('unexpected grid request '+path);return {_data:window.nodes,headers:new Headers(window.clockUnavailable?{}:{'X-Eternalia-Server-Time':'1000'})};};`;
const entry=`import {createApp,h,Suspense,ref} from 'vue';
import PageFrame from '~/components/PageFrame.vue';
import PageTitle from '~/components/PageTitle.vue';
import TopicPath from '~/components/TopicPath.vue';
import ReaderPanel from '~/components/ReaderPanel.vue';
import Grid from '~/components/AdminNodeGrid.vue';
const kind=ref('tip');
const root=createApp({setup(){return ()=>h(Suspense,{key:kind.value},{default:()=>h(Grid,{seriesId:'s',kind:kind.value,title:'設定管理'})})}});
root.component('ReaderPanel',ReaderPanel);root.component('PageFrame',PageFrame);root.component('PageTitle',PageTitle);root.component('TopicPath',TopicPath);
root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.mount('#root');`;
async function bundle(){const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-grid-scroll-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-grid-scroll',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);if(!descriptor.script&&!descriptor.scriptSetup){const tpl=compileTemplate({source:descriptor.template.content,filename:a.path,id:a.path});assert.deepEqual(tpl.errors,[]);return {contents:tpl.code+'\nexport default {render};',loader:'js',resolveDir:resolve(a.path,'..')};}const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});return result.outputFiles[0].text;}
const node=(id,kind,parentId,title)=>({id,kind,parentId,draft:{title,body:'',details:{}},order:0,revision:1,published:{value:{title,body:'',details:{}},sourceRevision:1,publishedAt:500,parentId,order:0},isPublic:true,publicSince:1000,updatedAt:1});
const fixture=[node('s','series',null,'世界'),node('c','category','s','カテゴリ'),node('tip','tip','c','長い設定名')];
export async function observeScroll(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const result={'出力.表内横移動':true,'出力.領域フォーカス':true,'出力.領域名':true,'出力.編集到達':true,'出力.ページ横はみ出しなし':true};
 try{
  const source=await readFile(resolve(app,'components/AdminNodeGrid.vue'),'utf8');
  const style=parse(source).descriptor.styles.map(s=>s.content).join('\n');
  const css=await readFile(resolve(app,'assets/css/eternalia.css'),'utf8');
  const js=await bundle();
  for(const width of [320,390]){
   const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[];
   try{
    page.on('pageerror',e=>errors.push(String(e)));
    await page.route('http://fixture.invalid/',r=>r.fulfill({contentType:'text/html',body:'<main style="width:100%;min-width:0"><div id="root"></div></main>'}));
    await page.goto('http://fixture.invalid/');
    await page.evaluate(nodes=>{window.nodes=nodes;window.tags=[];window.reads=[];window.writes=[];},fixture);
    await page.addStyleTag({content:css+'\n'+style});await page.addScriptTag({content:js});
    const sc=page.locator('.admin-grid-scroller'), link=sc.locator('a[href="/admin/series/s/settings/tips/tip/edit"]');
    await sc.getByRole('cell',{name:'pubVisible',exact:true}).waitFor();
    const initial=await sc.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,pageWidth:document.documentElement.clientWidth,pageScroll:document.documentElement.scrollWidth}));
    for(let i=0;i<20;i++){await page.keyboard.press('Tab');if(await sc.evaluate(el=>el.contains(document.activeElement)))break;}
    const focus=await sc.evaluate(el=>({self:document.activeElement===el,visible:el.matches(':focus-visible'),outline:getComputedStyle(el).outlineStyle,label:el.getAttribute('aria-label'),role:el.getAttribute('role')}));
    let right=false,left=false;
    if(focus.self&&initial.scroll>initial.width){
      await page.keyboard.press('ArrowRight');right=await page.waitForFunction(()=>document.querySelector('.admin-grid-scroller').scrollLeft>0,{},{timeout:1500}).then(()=>true,()=>false);
      await page.keyboard.press('ArrowLeft');left=await page.waitForFunction(()=>document.querySelector('.admin-grid-scroller').scrollLeft<=1,{},{timeout:1500}).then(()=>true,()=>false);
    }
    let edit=false;for(let i=0;i<20;i++){if(await link.evaluate(el=>el===document.activeElement)){edit=true;break;}await page.keyboard.press('Tab');}
    const editVisible=edit&&await link.evaluate(el=>{const a=el.getBoundingClientRect(),r=el.closest('.admin-grid-scroller').getBoundingClientRect();return a.left>=r.left-1&&a.right<=r.right+1&&el.matches(':focus-visible');});
    console.log('grid-scroll actual',JSON.stringify({width,initial,focus,right,left,editVisible}));
    result['出力.表内横移動']&&=right&&left;
    result['出力.領域フォーカス']&&=focus.self&&focus.visible&&focus.outline!=='none';
    result['出力.領域名']&&=focus.role==='region'&&focus.label==='設定管理';
    result['出力.編集到達']&&=editVisible;
    result['出力.ページ横はみ出しなし']&&=initial.pageScroll<=initial.pageWidth+1;
    assert.deepEqual(errors,[]);
   }finally{await page.close();}
  }
  return result;
 }finally{await browser.close();}
}
