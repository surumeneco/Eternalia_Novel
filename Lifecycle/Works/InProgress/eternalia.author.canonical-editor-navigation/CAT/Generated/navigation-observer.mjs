/** Observe all 24 canonical forms through actual Nuxt routes and persisted fixtures. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
const kinds=['series','volume','part','chapter','category','tip','tipSection','language','word','grammar','periodization','event'];
const labels={series:'シリーズ',volume:'編',part:'部',chapter:'章',category:'カテゴリ',tip:'設定',tipSection:'設定項目',language:'言語',word:'単語',grammar:'文法',periodization:'年代区分',event:'出来事'};
const parents={series:null,volume:'series',part:'volume',chapter:'part',category:'series',tip:'category',tipSection:'tip',language:'series',word:'language',grammar:'language',periodization:'series',event:'periodization'};
const groups={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',category:'settings/categories',tip:'settings/tips',tipSection:'settings/sections',language:'dictionaries/languages',word:'dictionaries/words',grammar:'dictionaries/grammar',periodization:'timeline/periods',event:'timeline/events'};
const areaLabels={stories:'ストーリー',settings:'設定集',dictionaries:'辞書',timeline:'年表'};
export async function observeNavigation(){
 const {base,browser,author,create,request,ready}=await openFixture(),mark='navigation-'+randomUUID(),ids={},title=k=>mark+'-'+k,noun=randomUUID();
 try{
  for(const k of kinds)ids[k]=await create(k,parents[k]?ids[parents[k]]:null,title(k),'',k==='language'?{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''}])}:k==='periodization'?{relativeYears:'100'}:k==='event'?{year:'-2'}:{});
  const root='/admin/series/'+ids.series, snapshot=async()=> (await request('GET','/api/admin/nodes')).sort((a,b)=>a.id.localeCompare(b.id)),before=await snapshot();
  const page=await author.newPage(),writes=[],errors=[],observations=[];await page.setViewportSize({width:390,height:844});
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(new URL(r.url()).origin===base&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+new URL(r.url()).pathname)});
  let headings=true,crumbs=true,returns=true,noLegacy=true;
  for(const k of kinds)for(const make of [true,false]){
   const path=make?(k==='series'?'/admin/series/create':root+'/create/'+k+'/'+ids[parents[k]]):(k==='series'?root+'/edit':root+'/'+groups[k]+'/'+ids[k]+'/edit');
   await page.goto(base+path);await ready(page);await page.locator(make?'form.create-form':'.admin-editor-page .studio-editor > form').waitFor();
   const expectedTitle=labels[k]+'：'+(make?'作成':title(k));await page.getByRole('heading',{name:expectedTitle,exact:true}).waitFor();
   const h1=await page.locator('main h1').allTextContents(), actual=await page.locator('.topic-path a').evaluateAll(xs=>xs.map(a=>[a.getAttribute('href'),a.textContent.trim()]));
   const expected=[['/','ホーム'],['/admin','管理ホーム'],['/admin/series','シリーズ']];
   if(k!=='series'){
    const area=groups[k].split('/')[0],areaPath=root+'/'+area;
    expected.push([root,title('series')],[areaPath,areaLabels[area]]);
    if(k==='tipSection')expected.push([root+'/settings/tips','設定'],[root+'/settings/tips/'+ids.tip+'/edit',title('tip')]);
    else if(k!=='language')expected.push([root+'/'+groups[k],labels[k]]);
   }
   const current=await page.locator('.topic-path [aria-current="page"]').allTextContents();
   const headingOk=equal(h1,[expectedTitle]),crumbOk=equal(actual,expected)&&equal(current,[expectedTitle]),returnOk=actual.at(-1)?.[0]===expected.at(-1)[0]&&new URL(page.url()).pathname===path,legacyOk=await page.locator('a[href^="/studio"],.studio-title,.studio-sidebar').count()===0;
   headings&&=headingOk;crumbs&&=crumbOk;returns&&=returnOk;noLegacy&&=legacyOk;
   observations.push({kind:k,make,headingOk,crumbOk,returnOk,legacyOk,actual,expected,current});
  }
  assert.deepEqual(errors,[]);const output={'出力.主見出し':headings,'出力.正規現在地':crumbs,'出力.所属復帰':returns,'出力.旧管理操作なし':noLegacy,'出力.書込なし':writes.length===0&&equal(await snapshot(),before)};
  console.log('EDITOR_NAVIGATION',JSON.stringify({output,observations,writes}));return {output};
 }finally{await browser.close()}
}
