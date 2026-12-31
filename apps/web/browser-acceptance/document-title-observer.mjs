import assert from 'node:assert/strict';
import {openFixture} from '../tests/generated/reader-contract-driver.mjs';
import {selectUiLanguage} from './ui-language.mjs';
const expected=h=>h==='Eternalia'?'Eternalia':h+' — Eternalia';
const read=async page=>{
  const h=page.locator('main h1');await h.first().waitFor();
  const {headings,title}=await page.evaluate(()=>({headings:[...document.querySelectorAll('main h1')].map(h=>h.textContent??''),title:document.title}));
  const text=headings[0]?.trim()??'';
  return {text,title,match:headings.length===1&&title===expected(text)};
};
export async function observeDocumentTitle(){
 const {base,f,browser,ready}=await openFixture();
 const s='/series/'+f.seriesA,story=s+'/stories',part=story+'/'+f.volume+'/parts/'+f.part,chapter=part+'/chapters/'+f.chapter;
 const category=s+'/settings/'+f.category,setting=category+'/'+f.tip,language=s+'/dictionaries/'+f.language,period=s+'/timeline/periods/'+f.period;
 const admin='/admin/series/'+f.seriesA,editor=admin+'/stories/chapters/'+f.chapter+'/edit',missing='/series/00000000-0000-4000-8000-000000000000',secret=s+'/settings/'+f.hiddenCategory+'/'+f.hiddenTip;
 const records=[];
 try{
  for(const [locale,width] of [['ja',320],['en',1280]]){
   const options={locale:locale==='ja'?'ja-JP':'en-US',viewport:{width,height:844}};
   const cookie={name:'eternalia-ui-language',value:locale,url:base};
   const auth={name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'};
   const anonymous=await browser.newContext(options),author=await browser.newContext(options);
   await anonymous.addCookies([cookie]);await author.addCookies([cookie,auth]);
   const page=await anonymous.newPage(),ap=await author.newPage();
   const visit=async(p,path)=>{await p.goto(base+path);await ready(p);return await read(p);};
   const publicRows=[];
   for(const path of ['/',s,story,chapter,setting,language+'/words/'+f.word,period+'/events/'+f.event])publicRows.push({path,...await visit(page,path)});
   const createChapter=admin+'/create/chapter/'+f.part;
   const authorRows=[];for(const path of ['/admin',admin+'/stories/chapters',editor,createChapter,admin+'/publication',admin+'/masters/tags']){
    if(path===createChapter){
     await ap.goto(base+path);await ready(ap);
     // The create admission resolves asynchronously after hydration. Observe the admitted screen, not its initial generic heading.
     const name=locale==='ja'?'章を追加':'Add Chapter';
     await ap.getByRole('heading',{level:1,name,exact:true}).waitFor();
     await ap.waitForFunction(title=>document.title===title,expected(name),{timeout:5000});
     authorRows.push({path,...await read(ap)});
    }else if(path===editor){
     // The authenticated editor loads its scoped draft after hydration.
     // A generic initial Edit heading is not the admitted editing screen.
     await ap.goto(base+path);await ready(ap);
     const name=(locale==='ja'?'':'Edit ')+f.prefix+'-unpublished-draft-title'+(locale==='ja'?'を編集':'');
     await ap.getByRole('heading',{level:1,name,exact:true}).waitFor({timeout:15000});
     await ap.waitForFunction(title=>document.title===title,expected(name),{timeout:15000});
     authorRows.push({path,...await read(ap)});
    }else authorRows.push({path,...await visit(ap,path)});
   }
   const denied=[];for(const path of [missing,secret,editor])denied.push({path,...await visit(page,path)});
   const ssr=[];
   for(const [path,authorized] of [['/',false],[chapter,false],[secret,false],[missing,false],[editor,true],[editor,false]]){
    const nojs=await browser.newContext({...options,javaScriptEnabled:false});
    await nojs.addCookies(authorized?[cookie,auth]:[cookie]);const p=await nojs.newPage();
    await p.goto(base+path);ssr.push({path,authorized,...await read(p)});await nojs.close();
   }
   await visit(page,s);const before=await read(page);
   await page.locator('main a[href="'+story+'"]').click();await page.waitForURL(base+story);await page.locator('main h1').first().waitFor();
   // Nuxt updates the URL before the destination page replaces the old DOM.
   const destination=locale==='ja'?'ストーリー':'Stories';
   await page.locator('main').getByRole('heading',{level:1,name:destination,exact:true}).waitFor();
   const next=await read(page);
   if(width===320)await page.locator('.nav-toggle').click();
   const other=locale==='ja'?'en':'ja';
   await selectUiLanguage(page,other);
   await page.locator('main').getByRole('heading',{level:1,name:other==='ja'?'ストーリー':'Stories',exact:true}).waitFor();
   const switched=await read(page);
   await page.goBack();await page.waitForURL(base+s);
   await page.locator('main').getByRole('heading',{level:1,name:before.text,exact:true}).waitFor();
   const back=await read(page);
   const publicChapter=publicRows.find(x=>x.path===chapter),draft=authorRows.find(x=>x.path===editor);
   const forbidden=[f.prefix+'-unpublished-draft-title',f.prefix+'-private-tip',f.prefix+'-private-category'];
   const publicOnly=[...publicRows,...denied,...ssr.filter(x=>!x.authorized),before,next,switched,back];
   const privacy=publicChapter.text===f.prefix+'-chapter-A'&&draft.text.includes(f.prefix+'-unpublished-draft-title')&&publicOnly.every(x=>forbidden.every(s=>!x.text.includes(s)&&!x.title.includes(s)));
   const row={locale,width,publicRows,authorRows,denied,ssr,before,next,switched,back,privacy,
    publicMatch:publicRows.every(x=>x.match),authorMatch:authorRows.every(x=>x.match),deniedMatch:denied.every(x=>x.match),ssrMatch:ssr.every(x=>x.match),
    navigation:before.match&&next.match&&switched.match&&back.match&&before.text!==next.text&&next.text!==switched.text&&back.text===before.text};
   records.push(row);await anonymous.close();await author.close();
  }
  const result={'出力.公開画面タイトル':records.every(r=>r.publicMatch),'出力.作者画面タイトル':records.every(r=>r.authorMatch),'出力.SSRタイトル':records.every(r=>r.ssrMatch),'出力.遷移言語追従':records.every(r=>r.navigation),'出力.拒否画面タイトル':records.every(r=>r.deniedMatch),'出力.公開秘匿維持':records.every(r=>r.privacy)};
  console.log('document title observed '+JSON.stringify(result));console.log('document title evidence '+JSON.stringify(records));return result;
 }finally{await browser.close();}
}
