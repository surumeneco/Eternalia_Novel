/** Actual author create/edit and anonymous public listing/detail. Existing domain projection oracle remains independent. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeProfile(_publicNodes){
 const {base,browser,author,anon,create,get,publish,request,ready}=await openFixture(),mark='language-profile-'+randomUUID();
 try{
  const series=await create('series',null,mark+'-world'),lang=await create('language',series,mark+'-lang','概要',{usagePeriod:'古代'}),other=await create('language',series,mark+'-other','',{usagePeriod:'非公開秘密'});
  const grammar=await create('grammar',lang,mark+'-first'),second=await create('grammar',lang,mark+'-second');await create('grammar',other,mark+'-foreign');
  for(const id of [series,lang,grammar,second])await publish(id);
  const root='/admin/series/'+series,make=root+'/create/language/'+series,edit=root+'/dictionaries/languages/'+lang+'/edit',page=await author.newPage(),writes=[],errors=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(new URL(r.url()).origin===base&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({method:r.method(),path:new URL(r.url()).pathname,body:r.postDataJSON()})});
  await page.goto(base+make);await ready(page);let form=page.locator('form.create-form');await form.waitFor();let field=form.getByLabel('使用時期',{exact:true});
  await field.fill('古代〜中世');await form.getByRole('button',{name:'キャンセル',exact:true}).click();const dialog=page.locator('dialog.eternalia-dialog[open]');await dialog.waitFor();await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();await dialog.waitFor({state:'hidden'});
  const cancelOk=await field.inputValue()==='古代〜中世'&&writes.length===0&&new URL(page.url()).pathname===make;
  await form.locator('input[maxlength="150"]').fill(mark+'-new');await form.getByLabel('概要',{exact:true}).fill('説明');
  const response=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/admin/nodes');await form.getByRole('button',{name:'作成',exact:true}).click();const reply=await response;assert.equal(reply.status(),201,await reply.text());const newId=(await reply.json()).id;
  await page.waitForURL(u=>u.pathname===root+'/dictionaries/languages/'+newId+'/edit');await page.locator('.admin-editor-page .studio-editor > form').waitFor();
  const created=await get(newId),w=writes[0],createOk=writes.length===1&&w.method==='POST'&&w.body.kind==='language'&&w.body.parentId===series&&w.body.content.body==='説明'&&w.body.content.details.usagePeriod==='古代〜中世'&&equal(JSON.parse(w.body.content.details.characters),[])&&equal(JSON.parse(w.body.content.details.wordClasses),[])&&created.draft.details.usagePeriod==='古代〜中世'&&created.draft.body==='説明'&&created.published===null;
  await page.goto(base+edit);await ready(page);form=page.locator('.admin-editor-page .studio-editor > form');await form.waitFor();field=form.getByLabel('使用時期',{exact:true});const original=await field.inputValue();await field.fill('近代');
  const saved=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname==='/api/admin/nodes/'+lang);await form.getByRole('button',{name:'下書きを保存',exact:true}).click();assert.ok((await saved).ok());
  const stored=await get(lang),editOk=original==='古代'&&writes.length===2&&writes[1].method==='PATCH'&&writes[1].path==='/api/admin/nodes/'+lang&&writes[1].body.content.details.usagePeriod==='近代'&&stored.draft.details.usagePeriod==='近代'&&stored.published.value.details.usagePeriod==='古代';
  const links=await form.locator('.language-grammar-list li a').evaluateAll(els=>els.map(el=>el.getAttribute('href')));
  const grammarOk=equal(links,[root+'/dictionaries/grammar/'+grammar+'/edit',root+'/dictionaries/grammar/'+second+'/edit'])&&await form.locator('.language-grammar-list a[href="'+root+'/create/grammar/'+lang+'"]').count()===1;
  const reader=await anon.newPage();reader.on('pageerror',e=>errors.push(String(e)));const publicRoot='/series/'+series+'/dictionaries';
  await reader.goto(base+publicRoot);await ready(reader);const listing=reader.locator('.domain-list');await listing.waitFor();const listingText=await listing.innerText();
  await reader.goto(base+publicRoot+'/'+lang+'/details');await ready(reader);const detail=reader.locator('main article');await detail.waitFor();const detailText=await detail.innerText();
  const readerOk=listingText.includes('使用時期：古代')&&detailText.includes('使用時期')&&detailText.includes('古代')&&!detailText.includes('usagePeriod')&&!listingText.includes('秘密')&&!detailText.includes('秘密')&&!listingText.includes('近代')&&!detailText.includes('近代')&&!listingText.includes(mark+'-new');
  const output={'出力.作成入力保存':createOk,'出力.編集入力保存':editOk,'出力.取消保護':cancelOk,'出力.読者表示':readerOk,'出力.文法一覧':grammarOk};console.log('LANGUAGE_PROFILE',JSON.stringify({output,links,listingText,detailText}));assert.deepEqual(errors,[]);return output;
 }finally{await browser.close()}
}
