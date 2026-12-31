import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openFixture} from '../tests/generated/reader-contract-driver.mjs';
const names={ja:{word:'単語一覧へ戻る',language:'言語詳細へ戻る',chapter:'目次',tocLabel:'目次へ戻る'},en:{word:'Back to word list',language:'Back to language details',chapter:'Contents',tocLabel:'Back to contents'}};
export async function observeDictionaryDetailNavigation(){
 const {base,browser,author,anon,create,get,publish,request,ready}=await openFixture();const rows=[];
 try{
  for(const [locale,width] of [['ja',320],['en',1280]]){
   const p='dictionary-navigation-'+randomUUID().slice(0,8),s=await create('series',null,p),l=await create('language',s,p+'-language','language overview',{characters:'[]',wordClasses:'[]'}),other=await create('language',s,p+'-other','',{characters:'[]',wordClasses:'[]'});
   const g=await create('grammar',l,p+'-grammar','public grammar body'),hidden=await create('grammar',l,p+'-secret','secret grammar body'),foreign=await create('grammar',other,p+'-foreign','foreign grammar body');
   const v=await create('volume',s,p+'-volume'),part=await create('part',v,p+'-part'),chapter=await create('chapter',part,p+'-chapter','chapter body');
   for(const id of [s,l,other,g,foreign,v,part,chapter])await publish(id);
   const path='/series/'+s+'/dictionaries/'+l,details=path+'/details',grammar=path+'/grammar/'+g,chapterPath='/series/'+s+'/stories/'+v+'/parts/'+part+'/chapters/'+chapter;
   const ctx=await browser.newContext({locale:locale==='ja'?'ja-JP':'en-US',viewport:{width,height:844}});
   await ctx.addCookies([{name:'eternalia-ui-language',value:locale,url:base}]);
   const page=await ctx.newPage(),n=names[locale];page.setDefaultTimeout(12000);
   const article=page.locator('main article');
   const goto=async url=>{await page.goto(base+url);await article.waitFor();await ready(page);};
   await goto(details);
   const word=article.getByRole('link',{name:n.word,exact:true});const wordLink=await word.count()===1&&await word.getAttribute('href')===path;
   const returnIcon=link=>link.locator('i.bi-arrow-left[aria-hidden="true"]');
   assert.equal(await returnIcon(word).evaluate(el=>getComputedStyle(el).marginInlineEnd),'6px');
   let wordArrival=false;if(wordLink){await word.click();await page.waitForURL(base+path);await page.locator('main .domain-filters').waitFor();wordArrival=true;}
   await goto(details);const grammarEntry=article.getByRole('link',{name:p+'-grammar',exact:true});const publicGrammar=await grammarEntry.count()===1&&await grammarEntry.getAttribute('href')===grammar;
   const secretExcluded=await article.getByText(p+'-secret',{exact:true}).count()===0&&await article.getByText(p+'-foreign',{exact:true}).count()===0;
   await grammarEntry.click();await page.waitForURL(base+grammar);await article.getByText('public grammar body',{exact:true}).waitFor();
   const context=(await page.locator('main').innerText()).includes(p+'-language')&&(await article.innerText()).includes('public grammar body');
   const back=article.getByRole('link',{name:n.language,exact:true});const backLink=await back.count()===1&&await back.getAttribute('href')===details;
   assert.equal(await returnIcon(back).count(),1);
   let arrived=false;if(backLink){await back.click();await page.waitForURL(base+details);await article.getByText('language overview',{exact:true}).waitFor();arrived=true;}
   await goto(chapterPath);const chapterLink=article.locator('.chapter-contents');const chapterToc=await chapterLink.count()===1&&await chapterLink.getAttribute('href')==='/series/'+s+'/stories/'+v+'/parts/'+part&&await chapterLink.textContent()===n.chapter&&
     await chapterLink.getAttribute('aria-label')===n.tocLabel&&await chapterLink.locator('.bi-list-ul').count()===1;
   await request('POST','/api/admin/nodes/'+l+'/visibility',{expectedRevision:(await get(l)).revision,isPublic:false,publicSince:null});
   const hiddenStatus=(await ctx.request.get(base+'/api/public/items/'+hidden)).status(),blockedGrammar=(await ctx.request.get(base+'/api/public/items/'+g)).status();
   await page.goto(base+grammar);await page.locator('main [role="alert"]').waitFor();
   const blockedBody=!(await page.locator('main').innerText()).includes('public grammar body')&&await article.count()===0;
   rows.push({locale,width,wordLink,wordArrival,publicGrammar,secretExcluded,context,backLink,arrived,chapterToc,hiddenStatus,blockedGrammar,blockedBody});await ctx.close();
  }
  const result={'出力.単語一覧導線':rows.every(r=>r.wordLink&&r.wordArrival),'出力.文法復帰導線':rows.every(r=>r.backLink&&r.arrived),'出力.言語文脈本文保持':rows.every(r=>r.publicGrammar&&r.context),'出力.公開境界保持':rows.every(r=>r.secretExcluded&&r.hiddenStatus===404&&r.blockedGrammar===404&&r.blockedBody),'出力.章目次維持':rows.every(r=>r.chapterToc)};
  console.log('dictionary detail navigation evidence '+JSON.stringify(rows));console.log('dictionary detail navigation observed '+JSON.stringify(result));return result;
 }finally{await browser.close();}
}
