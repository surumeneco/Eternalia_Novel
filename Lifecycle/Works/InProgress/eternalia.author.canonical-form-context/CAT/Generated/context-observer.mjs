/** All 24 existing Confirmed form contexts, observed in the real canonical Nuxt routes. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
const kinds=['series','volume','part','chapter','category','tip','tipSection','language','word','grammar','periodization','event'];
const labels={series:'シリーズ',volume:'編',part:'部',chapter:'章',category:'カテゴリ',tip:'設定',tipSection:'設定項目',language:'言語',word:'単語',grammar:'文法',periodization:'年代区分',event:'出来事'};
const parents={series:null,volume:'series',part:'volume',chapter:'part',category:'series',tip:'category',tipSection:'tip',language:'series',word:'language',grammar:'language',periodization:'series',event:'periodization'};
const groups={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',category:'settings/categories',tip:'settings/tips',tipSection:'settings/sections',language:'dictionaries/languages',word:'dictionaries/words',grammar:'dictionaries/grammar',periodization:'timeline/periods',event:'timeline/events'};
const expected={part:['volume'],chapter:['volume','part'],tip:['category'],tipSection:['tip'],word:['language'],grammar:['language'],event:['periodization']};
export async function observeContext(){
 const {base,browser,author,create,request,ready}=await openFixture();
 const mark='form-'+randomUUID(),ids={},title=k=>mark+'-'+k,noun=randomUUID();
 try{
  for(const k of kinds)ids[k]=await create(k,parents[k]?ids[parents[k]]:null,title(k),'',k==='language'?{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''}])}:k==='periodization'?{relativeYears:'100'}:k==='event'?{year:'-2'}:{});
  const root='/admin/series/'+ids.series;
  const snapshot=async()=> (await request('GET','/api/admin/nodes')).sort((a,b)=>a.id.localeCompare(b.id));
  const before=await snapshot(),page=await author.newPage(),writes=[],errors=[],observations=[];
  await page.setViewportSize({width:390,height:844});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+u.pathname)});
  let kindOk=true,parentOk=true;
  for(const k of kinds)for(const make of [true,false]){
   const path=make?(k==='series'?'/admin/series/create':root+'/create/'+k+'/'+ids[parents[k]]):(k==='series'?root+'/edit':root+'/'+groups[k]+'/'+ids[k]+'/edit');
   await page.goto(base+path);await ready(page);
   const form=page.locator(make?'form.create-form':'.admin-editor-page .studio-editor > form');await form.waitFor();
   const heading=page.getByRole('heading',{name:labels[k]+'：'+(make?'作成':title(k)),exact:true});await heading.waitFor();
   const fixed=(!make||await form.locator('.create-kind').innerText()==='種類：'+labels[k])&&await form.locator(':scope > label').getByRole('combobox',{name:'種類',exact:true}).count()===0;
   let actual;
   if(k==='event')actual=await form.locator('.timeline-year-editor .year-information').first().locator('dd').allTextContents();
   else if(k==='tipSection'&&!make)actual=await page.locator('.tip-section-parent a').allTextContents();
   else if(make&&['tip','tipSection'].includes(k))actual=await form.locator('.tip-create-parent').allTextContents();
   else actual=await page.locator(make?'.create-parent':'.edit-parent').allTextContents();
   const want=k==='event'?[title('periodization')]:k==='tipSection'&&!make?['親設定の編集に戻る：'+title('tip')]:(expected[k]??[]).map(p=>labels[p]+'：'+title(p));
   const parent=equal(actual,want)&&await page.locator('.studio-sidebar').count()===0&&new URL(page.url()).pathname===path;
   kindOk&&=fixed;parentOk&&=parent;observations.push({kind:k,make,fixed,parent,actual,want});
  }
  const writeOk=writes.length===0&&equal(await snapshot(),before);
  assert.deepEqual(errors,[]);
  const output={'出力.種別表示適合':kindOk,'出力.所属表示適合':parentOk,'出力.書込みなし':writeOk};
  console.log('CANONICAL_CONTEXT '+JSON.stringify({observations,output,writes}));return {output};
 }finally{await browser.close()}
}
