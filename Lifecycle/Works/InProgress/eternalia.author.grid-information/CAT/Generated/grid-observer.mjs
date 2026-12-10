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

const gridPaths=["/api/admin/grid/category?seriesId=s","/api/admin/grid/tip?seriesId=s","/api/admin/grid/word?seriesId=s"];
const useFetch=async (url)=>{const path=unref(url);const get=()=>{window.reads?.push(path);if(path==='/api/auth/me')return {authenticated:true};if(!gridPaths.includes(path))throw Error('unexpected useFetch '+path);return window.nodes;};const data=ref(get());return {data,pending:ref(false),error:ref(null),refresh:async()=>{data.value=get();}};};
const $fetch=async(path,options)=>{if(options?.method&&options.method!=='GET'){window.writes?.push(path);throw Error('unexpected write');}window.reads?.push(path);if(path==='/api/admin/series/s/masters/tags'&&Array.isArray(window.tags))return window.tags;throw Error('unexpected request '+path);};
$fetch.raw=async path=>{window.reads?.push(path);if(!gridPaths.includes(path))throw Error('unexpected grid request '+path);return {_data:window.nodes,headers:new Headers({'X-Eternalia-Server-Time':'1000'})};};`;
const entry=`import {createApp,h,Suspense,ref} from 'vue';
import PageFrame from '~/components/PageFrame.vue';
import PageTitle from '~/components/PageTitle.vue';
import TopicPath from '~/components/TopicPath.vue';
import ReaderPanel from '~/components/ReaderPanel.vue';
import Grid from '~/components/AdminNodeGrid.vue';
const kind=ref('category');window.switchGrid=value=>kind.value=value;
const root=createApp({setup(){return ()=>h(Suspense,{key:kind.value},{default:()=>h(Grid,{seriesId:'s',kind:kind.value,title:kind.value})})}});
root.component('ReaderPanel',ReaderPanel);root.component('PageFrame',PageFrame);root.component('PageTitle',PageTitle);root.component('TopicPath',TopicPath);
root.component('NuxtLink',{props:['to'],setup(p,ctx){return ()=>h('a',{href:typeof p.to==='string'?p.to:'#'},ctx.slots.default?.());}});root.mount('#root');`;
async function bundle(){const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-grid-information-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-grid-information',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);if(!descriptor.script&&!descriptor.scriptSetup){const tpl=compileTemplate({source:descriptor.template.content,filename:a.path,id:a.path});assert.deepEqual(tpl.errors,[]);return {contents:tpl.code+'\nexport default {render};',loader:'js',resolveDir:resolve(a.path,'..')};}const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});return result.outputFiles[0].text;}
const uuid=n=>`10000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const tag=uuid(1),foreignTag=uuid(2),noun=uuid(3),verb=uuid(4),otherNoun=uuid(5);
function make(id,kind,parentId,title,order=0,details={},pub=false,pubParent=parentId,publicSince=1000){const draft={title,body:'',details};return {id,kind,parentId,draft,order,revision:1,published:pub?{value:structuredClone(draft),sourceRevision:1,publishedAt:500,parentId:pubParent,order}:null,isPublic:pub,publicSince:pub?publicSince:null,updatedAt:1};}
const sense=(n,id,definition)=>({id:uuid(n),partOfSpeechId:id,definition,etymologies:[]});
const word=(id,language,title,order,meanings)=>make(id,'word',language,title,order,{meanings:JSON.stringify(meanings)});
const classes=JSON.stringify([{id:noun,name:'Noun',description:''},{id:verb,name:'Verb',description:''}]);
const fixture=[make('s','series',null,'World',0,{},true),make('foreign','series',null,'Foreign world',0,{},true),
 make('ca','category','s','Category A',0,{},true),make('cb','category','s','Category B',1,{},true),make('cc','category','s','Hidden category',2),make('cz','category','s','Empty category',3,{},true),make('foreign-cat','category','foreign','Foreign category',0,{},true),
 make('t1','tip','ca','First tip',0,{tagIds:JSON.stringify([tag,foreignTag])},true),make('t2','tip','cb','Moved tip',1,{},true,'ca'),make('t3','tip','ca','Draft tip',2),make('t4','tip','cb','Future tip',3,{},true,'cb',1001),make('t5','tip','cc','Hidden tip',0,{},true),make('foreign-tip','tip','foreign-cat','Foreign tip',0,{},true),
 make('l1','language','s','Language A',0,{characters:JSON.stringify(['z','a'].map((glyph,i)=>({id:uuid(30+i),glyph,pronunciation:'',canStart:true,canEnd:true,nextIds:[]}))),wordClasses:classes}),
 make('l2','language','s','Language B',1,{wordClasses:JSON.stringify([{id:otherNoun,name:'Noun',description:''}])}),make('l3','language','foreign','Foreign language',0,{wordClasses:classes}),
 word('wz','l1','z',10,[sense(10,noun,'sky'),sense(11,verb,'flow')]),word('wa','l1','a',0,[sense(12,verb,'sky')]),word('wb','l2','b',0,[sense(13,otherNoun,'sky')]),word('wf','l3','foreign word',0,[sense(14,noun,'sky')])];
export async function observeGrid(){const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],writes=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.url());});
 await page.route('http://fixture.invalid/',r=>r.fulfill({contentType:'text/html',body:'<div id="root"></div>'}));await page.goto('http://fixture.invalid/');
 await page.evaluate(({nodes,tags})=>{window.nodes=nodes;window.tags=tags;window.reads=[];window.writes=[];},{nodes:fixture,tags:[{id:tag,seriesId:'s',group:'Lore',name:'Magic'},{id:foreignTag,seriesId:'foreign',group:'Secret',name:'Foreign tag secret'}]});
 await page.addScriptTag({content:await bundle()});
 const table=page.locator('.admin-node-grid');const row=title=>table.locator('tbody tr').filter({has:page.getByRole('rowheader',{name:title,exact:true})});const names=()=>table.locator('tbody th[scope="row"]').allTextContents();
 const cell=async(title,key)=>{const headers=await table.locator('thead th').allTextContents();const i=headers.indexOf(key);if(i<0||await row(title).count()!==1)return null;return (await row(title).locator('th,td').allTextContents())[i]?.trim()??null;};
 await table.locator('tbody tr').first().waitFor();
 if(await table.getByRole('columnheader',{name:'gridPublicTipCount'}).count())await page.waitForFunction(()=>Array.from(document.querySelectorAll('.admin-node-grid tbody tr:first-child td')).some(cell=>cell.textContent?.trim()==='2'));
 const countRows=await Promise.all(['Category A','Category B','Hidden category','Empty category'].map(async title=>[title,await cell(title,'gridManagedTipCount'),await cell(title,'gridPublicTipCount')]));
 const counts=JSON.stringify(countRows)===JSON.stringify([['Category A','2','2'],['Category B','2','0'],['Hidden category','1','0'],['Empty category','0','0']])&&!(await names()).includes('Foreign category');
 async function switchGrid(kind){await page.evaluate(kind=>window.switchGrid(kind),kind);await page.getByRole('heading',{name:kind,exact:true}).waitFor();await table.locator('tbody tr').first().waitFor();}
 await switchGrid('tip');
 const tipSearch=page.getByRole('searchbox',{name:'readerTipSearch'});let tagsOk=false,tagCell=null;
 if(await tipSearch.count()){
  await page.waitForFunction(()=>document.querySelector('.admin-node-grid')?.textContent.includes('Magic'));
  tagCell=await cell('First tip','readerTags');
  await tipSearch.fill('magic');const tagMatch=JSON.stringify(await names())===JSON.stringify(['First tip']);
  await tipSearch.fill('category b');const categoryMatch=JSON.stringify((await names()).sort())===JSON.stringify(['Future tip','Moved tip']);
  await tipSearch.fill('moved');const titleMatch=JSON.stringify(await names())===JSON.stringify(['Moved tip']);
  await tipSearch.fill('foreign tag secret');const foreignMatch=(await names()).length===0;
  tagsOk=!!tagCell?.includes('Magic')&&!tagCell.includes('Foreign tag secret')&&tagMatch&&categoryMatch&&titleMatch&&foreignMatch;
 }
 await switchGrid('word');const pos=page.getByRole('combobox',{name:'readerPartOfSpeechFilter'}),search=page.getByRole('searchbox',{name:'readerWordSearch'});const wordRows=await names();const wordCell=await cell('z','gridWordSenses');const wordOk=JSON.stringify(wordRows)===JSON.stringify(['z','a','b'])&&!!wordCell&&wordCell.includes('Noun')&&wordCell.includes('sky')&&wordCell.includes('Verb')&&wordCell.includes('flow')&&wordCell.indexOf('Noun')<wordCell.indexOf('Verb');let searchOk=false;
 if(await pos.count()&&await search.count()){
  await page.locator('[data-parent-filter="language"]').selectOption('l1');await pos.selectOption('l1/'+verb);
  await search.fill('sky');const sameSense=JSON.stringify(await names())===JSON.stringify(['a']);
  await search.fill('z');const spelling=JSON.stringify(await names())===JSON.stringify(['z']);
  await page.locator('[data-parent-filter="language"]').selectOption('');await search.fill('sky');await pos.selectOption('l2/'+otherNoun);const other=JSON.stringify(await names())===JSON.stringify(['b']);
  searchOk=sameSense&&spelling&&other;
 }
 const transport=await page.evaluate(()=>({reads:window.reads,writes:window.writes}));const result={'出力.カテゴリ件数':counts,'出力.設定タグ検索':tagsOk,'出力.単語意味品詞':wordOk,'出力.単語条件検索':searchOk,'出力.書込みなし':writes.length===0&&transport.writes.length===0&&transport.reads.every(p=>['/api/auth/me','/api/admin/grid/category?seriesId=s','/api/admin/grid/tip?seriesId=s','/api/admin/grid/word?seriesId=s','/api/admin/series/s/masters/tags'].includes(p))};console.log('grid-information actual',JSON.stringify({result,countRows,tagCell,wordRows,wordCell,transport}));assert.deepEqual(errors,[]);return result;
 }finally{await browser.close();}}
