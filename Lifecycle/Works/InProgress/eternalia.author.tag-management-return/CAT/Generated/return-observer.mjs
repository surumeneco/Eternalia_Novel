/** Actual Vue SFC/Chromium; isolated Nuxt/auth and API fixture. The full app/DB is covered separately. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { parse, compileScript } from '@vue/compiler-sfc';
import { build } from 'esbuild';
import { chromium } from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url));
const app=resolve(repo,'apps/web/app');
const globals=`import {useRecoveryConfirmation,useAuthorRecovery} from '~/composables/useAuthorRecovery';
import {ref,computed,reactive,watch,onMounted,onBeforeUnmount,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useRoute=()=>({params:{id:window.fixture.series},path:'/admin/series/'+window.fixture.series});
const useAppDialog=()=>({confirm:async(message,details)=>{window.confirmations.push({message,details});return window.accept;}});
const onBeforeRouteLeave=()=>{},onBeforeRouteUpdate=()=>{};
const useFetch=async path=>({data:ref(path==='/api/auth/me'?{authenticated:true,configured:true}:[]),pending:ref(false),error:ref(null),refresh:async()=>{}});
const $fetch=(...args)=>window.api(...args);`;
async function bundle(){
  const entry=`import {createApp,h,Suspense,ref} from 'vue';
import Tip from '~/components/TipLinksEditor.vue';import Memo from '~/components/AuthorMemoEditor.vue';
window.mountEditor=(f,kind)=>{window.fixture=f;window.requests=[];window.confirmations=[];window.accept=false;window.failTagRead=false;
const tags=f.tags.map(x=>({...x})),memos=[{...f.memo}];const api='/api/admin/series/'+f.series;
window.api=async(path,options={})=>{const method=options.method??'GET';window.requests.push({path,method,body:options.body});
 if(path===api+'/masters/tags'){
  if(method==='GET'){if(window.failTagRead)throw Error('catalog unavailable');return tags.map(x=>({...x}));}
  if(method==='POST'){const row={id:f.newId,seriesId:f.series,revision:1,...options.body};tags.push(row);return row;}
 }
 if(path===api+'/memos'&&method==='GET')return memos.map(x=>({...x}));
 if(path===api+'/memos/'+f.memo.id&&method==='PATCH'){memos[0]={...memos[0],...options.body,revision:memos[0].revision+1};return memos[0];}
 if(path==='/api/admin/masters/tags')return [];
 throw Error('unexpected '+method+' '+path);
};
const title=ref('Original title'),body=ref('Original body'),selected=ref(JSON.stringify([f.tags[0].id])),related=ref('[]');
const nodes=[{kind:'series',id:f.series,parentId:null,draft:{title:'Series A'}},{kind:'category',id:'category',parentId:f.series,draft:{title:'Category'}},{kind:'tip',id:'tip',parentId:'category',draft:{title:'Tip'}}];
const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>kind==='memo'?h(Memo,{seriesId:f.series}):h('form',{class:'test-parent',onSubmit:e=>e.preventDefault()},[
 h('input',{class:'test-title',value:title.value,onInput:e=>title.value=e.target.value}),h('textarea',{value:body.value,onInput:e=>body.value=e.target.value}),
 h(Tip,{selectedId:'tip',nodes,tags:selected.value,relatedTipIds:related.value,'onUpdate:tags':v=>selected.value=v,'onUpdate:relatedTipIds':v=>related.value=v}),h('output',{class:'test-tag-ids'},selected.value)
 ]),fallback:()=>h('p','loading')})}});
const wrapper={setup(_,ctx){return ()=>h('section',ctx.slots.default?.())}};for(const key of ['ReaderPanel','TopicPath'])root.component(key,wrapper);
root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:p.to,onClick:e=>e.preventDefault()},ctx.slots.default?.())}});root.mount('#root');};`;
  const result=await build({stdin:{contents:entry,resolveDir:app,loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'return-sfc',setup(b){
    b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
    b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/useAuthorRecovery\.ts$/},async a=>{
   const imports=globals.split('\n').filter(line=>/^const use(UiLocale|AppDialog)=|^import \{translateUiMessage\}/.test(line)).join('\n');
   return {contents:imports+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')};
 });
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);return {contents:globals+'\n'+compileScript(descriptor,{id:a.path,inlineTemplate:true}).content,loader:'ts',resolveDir:resolve(a.path,'..')};});
  }}]});return result.outputFiles[0].text;
}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
function fixture(){const series=uid(1);const tags=[['A','First'],['B','Second'],['C','Third']].map(([group,name],i)=>({id:uid(10+i),seriesId:series,group,name,order:i,revision:1}));return {series,tags,newId:uid(13),memo:{id:uid(2),seriesId:series,title:'Own memo',body:'Original note',tags:[tags[0].id],revision:1,createdAt:'2026-12-04T00:00:00Z',updatedAt:'2026-12-04T00:00:00Z'}};}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function observeEditor(browser,script,kind,operation,success){
 const f=fixture(),page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
 const api='/api/admin/series/'+f.series+'/masters/tags';page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.setContent('<div style="height:350px"></div><div id="root"></div><div style="height:1000px"></div>');await page.addScriptTag({content:script});await page.evaluate(({f,kind})=>window.mountEditor(f,kind),{f,kind});
  if(kind==='memo'){await page.getByRole('button',{name:/Own memo/}).click();}
  const parent=page.locator(kind==='memo'?'.memo-editor':'.test-parent');
  await parent.locator(kind==='memo'?'input[data-field="title"]':'.test-title').fill('Changed title / 未保存');
  await parent.locator('textarea').fill('Changed body / 未保存\nsecond line');
  const picker=parent.locator(kind==='memo'?'.memo-tag-selector':'.tip-links-editor');
  const select=picker.locator(kind==='memo'?'select':'.tag-add select');
  await select.locator(`option[value="${f.tags[1].id}"]`).waitFor({state:'attached'});
  const options=()=>select.locator('option').evaluateAll(xs=>xs.filter(x=>x.value).map(x=>({id:x.value,label:x.textContent.trim()})));
  const ids=async()=>kind==='tip'?JSON.parse(await parent.locator('.test-tag-ids').textContent()):await picker.locator('.tag-list li span,.memo-tag-list li span').evaluateAll(xs=>xs.map(x=>x.textContent.trim()));
  const parentValues=()=>parent.locator('input,textarea,select').evaluateAll(xs=>xs.filter(x=>!x.closest('.tag-picker,.tag-add,.memo-tag-selector,dialog')).map(x=>({tag:x.tagName,value:x.value})));
  const label=tag=>({id:tag.id,label:tag.group+' / '+tag.name});
  const expectedSelection=rows=>kind==='tip'?rows.map(x=>x.id):rows.map(x=>x.name);
  const beforeOptions=await options(),beforeIds=await ids(),before=await parentValues();
  let called=false,reacquired=false,display=false,loadFailed=false,candidateOK=false,selectionOK=false,cancelRetained=true,positionOK=true;
  if(operation==='選択'){
   const search=picker.getByRole('searchbox',{name:'タグを検索'});
   if(await search.count()){
    await search.fill('Second');
    const filteredByName=await options();const afterSearch=await ids();
    await search.fill('B');const filteredByGroup=await options();
    await select.selectOption(f.tags[1].id);await picker.getByRole('button',{name:'タグを追加',exact:true}).click();const afterAdd=await ids();
    await picker.getByRole('button',{name:'FirsttipRemoveSuffix',exact:true}).click();
    await search.fill('');
    selectionOK=equal(afterSearch,beforeIds)&&equal(afterAdd,expectedSelection(f.tags.slice(0,2)))&&equal(await ids(),expectedSelection([f.tags[1]]));
    candidateOK=equal(filteredByName,[label(f.tags[1])])&&equal(filteredByGroup,[label(f.tags[1])])&&equal(await options(),[label(f.tags[0]),label(f.tags[2])]);
   }
  }else{
   const link=picker.getByRole('link',{name:'tagMaster',exact:true});await link.scrollIntoViewIfNeeded();
   const startY=await page.evaluate(()=>window.scrollY);await link.click();
   const dialog=page.locator('dialog.tag-management-dialog[open]');
   await dialog.waitFor({timeout:2000}).catch(()=>{});
   called=await dialog.count()===1;
   if(called){
    await dialog.getByRole('textbox',{name:'新規タググループ'}).fill('New group');await dialog.getByRole('textbox',{name:'新規名称'}).fill('Fresh tag');
    const reqCount=()=>page.evaluate(api=>window.requests.filter(x=>x.path===api&&x.method==='GET').length,api);
    const close=dialog.getByRole('button',{name:'編集に戻る',exact:true});
    if(operation==='取消'){
     const count=await reqCount();await close.click();await page.waitForFunction(()=>window.confirmations.length>0,{},{timeout:2000}).catch(()=>{});
     display=await dialog.count()===1;reacquired=(await reqCount())>count;
     cancelRetained=display&&await dialog.getByRole('textbox',{name:'新規名称'}).inputValue()==='Fresh tag';
     candidateOK=equal(await options(),beforeOptions);
    }else{
     await dialog.getByRole('button',{name:'追加',exact:true}).click();await dialog.getByText('項目を追加しました。',{exact:true}).waitFor();
     const count=await reqCount();await page.evaluate(success=>{window.accept=true;window.failTagRead=!success},success);await close.click();
     await dialog.waitFor({state:'hidden',timeout:4000}).catch(()=>{});display=await dialog.count()===1;
     await page.waitForFunction(({api,count})=>window.requests.filter(x=>x.path===api&&x.method==='GET').length>count,{api,count},{timeout:3000}).catch(()=>{});
     reacquired=(await reqCount())>count;
     if(success)await select.locator(`option[value="${f.newId}"]`).waitFor({state:'attached',timeout:3000}).catch(()=>{});
     else await picker.getByRole('alert').filter({hasText:'タグマスタを取得できません'}).waitFor({timeout:3000}).catch(()=>{});
     loadFailed=await picker.getByRole('alert').filter({hasText:'タグマスタを取得できません'}).count()>0;
     candidateOK=equal(await options(),success?[...beforeOptions,{id:f.newId,label:'New group / Fresh tag'}]:beforeOptions);
    }
    called=called&&await page.evaluate(api=>window.requests.some(x=>x.path===api&&x.method==='GET'),api);
   }else{display=false;candidateOK=operation==='取消'||!success?equal(await options(),beforeOptions):false;cancelRetained=operation!=='取消';}
   selectionOK=equal(await ids(),beforeIds);positionOK=Math.abs((await page.evaluate(()=>window.scrollY))-startY)<=1;
  }
  const parentRetained=equal(await parentValues(),before);
  const noParentWrite=await page.evaluate(api=>window.requests.every(x=>x.method==='GET'||x.path.startsWith(api)),api);
  assert.deepEqual(errors,[]);
  return {'出力.管理表示':display,'出力.正規管理呼出':called,'出力.再取得':reacquired,'出力.元入力保持':parentRetained,'出力.選択適合':selectionOK,'出力.候補適合':candidateOK,'出力.取得失敗':loadFailed,'出力.親書込なし':noParentWrite,'出力.位置保持':positionOK,'出力.取消入力保持':cancelRetained};
 }finally{await page.close();}
}
export async function observeReturn(operation,success){
 const script=await bundle(),browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});
 try{const tip=await observeEditor(browser,script,'tip',operation,success);const memo=await observeEditor(browser,script,'memo',operation,success);assert.deepEqual(memo,tip,'same required observations at both editing surfaces');return tip;}finally{await browser.close();}
}
