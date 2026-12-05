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
let mounted;window.mountStudio=f=>{
 if(mounted)mounted.unmount();
 window.states={};window.guards=[];window.stats={writes:[],reads:0,tagReads:[],confirmations:0,nav:[],pending:0,failTagRead:false};
 window.route=reactive({path:f.path,fullPath:f.path,query:{},params:{}});
 let nodes=structuredClone(f.nodes),catalog=structuredClone(f.catalog);
 window.api=async(path,options)=>{
  window.stats.pending++;
  try{
   if(path==='/api/admin/nodes'&&!options?.method){window.stats.reads++;return structuredClone(nodes);}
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
 window.navigate=async(path)=>{window.stats.nav.push(path);return undefined;};
 const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}},empty={setup(){return ()=>null;}},reference={props:['selectedId','nodes'],setup(p){return ()=>h('div',{'data-fixture-reference':p.selectedId});}};
 const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Studio,f.create?{canonicalCreate:{seriesId:f.series,parentId:f.parent,kind:f.kind}}:{canonicalTarget:{seriesId:f.series,nodeId:f.nodeId,kind:f.kind}})})}});
 root.component('ReaderPanel',pass);root.component('TopicPath',empty);root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.component('AuthorReferencePanel',reference);root.component('RichContent',empty);root.mount('#root');mounted=root;
};`;
let bundleCache;
async function bundle(){if(bundleCache)return bundleCache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-studio-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-studio',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 b.onLoad({filter:/useDuplicateWordHandoff\.ts$/},async a=>({contents:globals+'\n'+await readFile(a.path,'utf8'),loader:'ts',resolveDir:resolve(a.path,'..')}));
 }}]});bundleCache=result.outputFiles[0].text;return bundleCache;}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const [series,category,tip,sectionA,sectionB,foreignTip,foreignSection,created]=Array.from({length:8},(_,i)=>uid(i+1));
const presets=[{title:'Origin',body:'Origin template'},{title:'History',body:'History template'}];
const item=(id,kind,parentId,title,order=0,body='',details={})=>({id,kind,parentId,order,draft:{title,body,details},revision:1,published:null,isPublic:false,publicSince:null,updatedAt:1});
const nodes=[item(series,'series',null,'World'),item(category,'category',series,'People',0,'',{presets:JSON.stringify(presets)}),item(tip,'tip',category,'Hero'),item(sectionB,'tipSection',tip,'Own history',9,'Independent history'),item(sectionA,'tipSection',tip,'Own origin',3,'Independent origin'),item(foreignTip,'tip',category,'Other hero'),item(foreignSection,'tipSection',foreignTip,'Foreign item')];
const editPath=(kind,id)=>`/admin/series/${series}/settings/${kind==='tip'?'tips':'sections'}/${id}/edit`;
const createPath=(kind,parent)=>`/admin/series/${series}/create/${kind}/${parent}`;
const result=(display,input,write,nav)=>({output:{'出力.表示適合':display,'出力.入力保持':input,'出力.書込み適合':write,'出力.導線適合':nav}});
export async function observeSections(condition){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.setContent('<div id="root"></div>');await page.addScriptTag({content:await bundle()});
  const mount=async(kind,parent,nodeId)=>{
   await page.evaluate(f=>window.mountStudio(f),{series,parent,nodeId,kind,create:!nodeId,path:nodeId?editPath(kind,nodeId):createPath(kind,parent),tagApi:`/api/admin/series/${series}/masters/tags`,catalog:[],nodes,newId:created});
   const form=page.locator(nodeId?'.studio-editor > form':'form.create-form');await form.waitFor({timeout:5000});return form;
  };
  const stats=()=>page.evaluate(()=>window.stats);
  const submit=async(form)=>{await form.getByRole('button',{name:'studioCreate',exact:true}).click();await page.waitForFunction(()=>window.stats.writes.length===1&&window.stats.nav.length===1&&window.stats.pending===0);return await stats();};
  const checkWrite=(s,kind,parent,body)=>s.writes.length===1&&s.writes[0].path==='/api/admin/nodes'&&s.writes[0].method==='POST'&&s.writes[0].body.kind===kind&&s.writes[0].body.parentId===parent&&s.writes[0].body.content.body===body&&s.writes[0].body.isPublic!==true;
  let form=await mount('category',series);let editor=form.locator('.presets-editor');
  if(!await editor.count()){console.log('Expected category creation preset editor missing');assert.deepEqual(errors,[]);return result(false,false,false,false);}
  await editor.getByRole('button',{name:'studioAddItem',exact:true}).click();
  await editor.locator('input').first().fill('Title A');await editor.locator('textarea').first().fill('Body A');
  await editor.getByRole('button',{name:'studioAddItem',exact:true}).click();
  await editor.locator('input').nth(1).fill('Title B');await editor.locator('textarea').nth(1).fill('Body B');
  await editor.locator('.preset-item').nth(1).getByRole('button',{name:'orderUp',exact:true}).click();
  let display=isDeepStrictEqual(await editor.locator('input').evaluateAll(xs=>xs.map(x=>x.value)),['Title B','Title A']);
  await form.getByRole('button',{name:'studioCancel',exact:true}).click();
  let s=await stats(),input=s.confirmations===1&&await form.count()===1&&isDeepStrictEqual(await editor.locator('textarea').evaluateAll(xs=>xs.map(x=>x.value)),['Body B','Body A']);let write=s.writes.length===0,nav=s.nav.length===0;
  if(condition==='未保存離脱取消'){
   form=await mount('tipSection',tip);const body=form.locator('textarea[maxlength="100000"]');if(!await body.count())return result(false,false,write,false);
   await body.fill('only body');await form.getByRole('button',{name:'studioCancel',exact:true}).click();s=await stats();input&&=s.confirmations===1&&await body.inputValue()==='only body';write&&=s.writes.length===0;nav&&=s.nav.length===0;
   form=await mount('tipSection',null,sectionA);const parent=page.locator('.tip-section-parent a');display&&=await parent.count()===1&&await parent.getAttribute('href')===editPath('tip',tip);
   await form.locator('textarea[maxlength="100000"]').fill('changed independent text');
   const allowed=await page.evaluate(async path=>await window.guards[0]({path},{path:window.route.path}),editPath('tip',tip));s=await stats();input&&=await form.locator('textarea[maxlength="100000"]').inputValue()==='changed independent text';nav&&=allowed===false&&s.confirmations===1&&s.nav.length===0;write&&=s.writes.length===0;
   assert.deepEqual(errors,[]);return result(display,input,write,nav);
  }
  await form.locator(':scope > label input[maxlength="150"]').fill('New category');s=await submit(form);
  write&&=checkWrite(s,'category',series,'')&&isDeepStrictEqual(JSON.parse(s.writes[0].body.content.details.presets),[{title:'Title B',body:'Body B'},{title:'Title A',body:'Body A'}]);nav&&=s.nav[0].endsWith('/settings/categories/'+created+'/edit');
  form=await mount('tip',category);const preview=form.locator('.tip-preset-preview');if(!await preview.count())return result(false,input,write,false);
  display&&=await form.locator('.tip-create-parent').innerText()==='studioKindCategory：People'&&isDeepStrictEqual(await preview.locator('li strong').allTextContents(),presets.map(p=>p.title))&&isDeepStrictEqual(await preview.locator('li p').allTextContents(),presets.map(p=>p.body));
  await form.locator(':scope > label input[maxlength="150"]').fill('New setting');await form.locator('textarea[maxlength="100000"]').fill('summary');s=await stats();write&&=s.writes.length===0;input&&=await form.locator('textarea[maxlength="100000"]').inputValue()==='summary';s=await submit(form);write&&=checkWrite(s,'tip',category,'summary')&&!('presets' in s.writes[0].body.content.details);nav&&=s.nav[0]===editPath('tip',created);
  form=await mount('tip',null,tip);const list=form.locator('.tip-section-list');if(!await list.count())return result(false,input,write,false);
  display&&=isDeepStrictEqual(await list.locator('li a').allTextContents(),['Own origin','Own history']);nav&&=isDeepStrictEqual(await list.locator('li a').evaluateAll(xs=>xs.map(x=>x.getAttribute('href'))),[editPath('tipSection',sectionA),editPath('tipSection',sectionB)])&&await list.getByRole('link',{name:'tipSectionAdd',exact:true}).getAttribute('href')===createPath('tipSection',tip);
  write&&=(await stats()).writes.length===0;
  form=await mount('tipSection',tip);display&&=await form.locator('.tip-create-parent').innerText()==='tip：Hero';await form.locator(':scope > label input[maxlength="150"]').fill('Added section');const body=form.locator('textarea[maxlength="100000"]');if(!await body.count())return result(false,false,write,false);await body.fill('Independent body');input&&=await body.inputValue()==='Independent body';s=await submit(form);write&&=checkWrite(s,'tipSection',tip,'Independent body');nav&&=s.nav[0]===editPath('tipSection',created);
  form=await mount('tipSection',null,sectionA);const parent=page.locator('.tip-section-parent a');nav&&=await parent.count()===1&&await parent.getAttribute('href')===editPath('tip',tip);input&&=await form.locator('textarea[maxlength="100000"]').inputValue()==='Independent origin';write&&=(await stats()).writes.length===0;
  assert.deepEqual(errors,[]);return result(display,input,write,nav);
 }finally{await browser.close();}
}
