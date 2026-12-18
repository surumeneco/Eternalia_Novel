/** Real Vue SFC and Chromium. API transport is an isolated fixture, not PostgreSQL evidence. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { parse, compileScript } from '@vue/compiler-sfc';
import { build } from 'esbuild';
import { chromium } from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url));
const app=resolve(repo,'apps/web/app');
const globals=`import {ref,computed,reactive,watch,onMounted,onBeforeUnmount,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const $fetch=(...args)=>window.api(...args);`;
async function bundle(){
 const entry=`import {createApp,h} from 'vue';import Component from '~/components/TipLinksEditor.vue';
 window.mountScope=series=>{window.requests=[];const nodes=[{kind:'tip',id:'tip',parentId:'category',draft:{title:'Tip'}},{kind:'category',id:'category',parentId:series,draft:{title:'Category'}}];
 if(series)nodes.push({kind:'series',id:series,parentId:null,draft:{title:'Series'}});
 window.api=async path=>{window.requests.push(path);return path==='/api/admin/series/'+encodeURIComponent(series)+'/masters/tags'?[{id:'own',seriesId:series,group:'A',name:'Own',order:0}]:[{id:'legacy',group:'B',name:'Legacy',order:0}];};
 const root=createApp({render:()=>h(Component,{selectedId:'tip',nodes,tags:'[]',relatedTipIds:'[]'})});
 root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:p.to},ctx.slots.default?.());}});root.mount('#root');};`;
 const result=await build({stdin:{contents:entry,resolveDir:app,loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'scope-sfc',setup(b){b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);return {contents:globals+'\n'+compileScript(descriptor,{id:a.path,inlineTemplate:true}).content,loader:'ts',resolveDir:resolve(a.path,'..')};});}}]});return result.outputFiles[0].text;
}
function scopeOf(path,api=false){const pattern=api?/^\/api\/admin\/series\/([^/]+)\/masters\/tags$/:/^\/admin\/series\/([^/]+)\/masters\/tags$/;const match=path?.match(pattern);return match?decodeURIComponent(match[1]):'';}
export async function observeScope(series){
 const browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});
 try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.setContent('<div id="root"></div>');await page.addScriptTag({content:await bundle()});await page.evaluate(series=>window.mountScope(series),series);
 await page.locator('.tag-add select').waitFor();
 if(series)await page.waitForFunction(()=>document.querySelector('.tag-add select')?.options.length>1);
 else await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const requests=await page.evaluate(()=>window.requests);const links=page.locator('.tip-links-editor a');const href=await links.count()?await links.first().getAttribute('href'):null;
 const candidates=await page.locator('.tag-add select option').evaluateAll(options=>options.map(x=>x.value).filter(Boolean));
 const expected=series?['own']:[];assert.deepEqual(errors,[]);
 return {'出力.取得所属':scopeOf(requests.find(x=>x.includes('/masters/tags')),true),'出力.管理所属':scopeOf(href),'出力.候補適合':JSON.stringify(candidates)===JSON.stringify(expected),'出力.旧共通要求':requests.includes('/api/admin/masters/tags')};
 }finally{await browser.close();}
}
