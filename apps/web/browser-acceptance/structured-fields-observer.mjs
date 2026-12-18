import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';
const observe=field=>field.evaluate(el=>({invalid:el.getAttribute('aria-invalid')==='true',focused:document.activeElement===el,description:(el.getAttribute('aria-describedby')||'').split(' ').map(id=>document.getElementById(id)?.textContent?.trim()||'').join(' '),nativeValid:el.validity.valid}));
export async function observeStructuredFields(){
 const result={"出力.欄別修正案内":true,"出力.不正時送信なし":true,"出力.入力保持":true,"出力.訂正後保存":true,"出力.公開版維持":true};
 for(const locale of ['ja','en']){
 const {base,browser,author,create,get,publish,ready}=await openFixture();
 try{
 await author.addCookies([{name:'eternalia-ui-language',value:locale,url:base}]);
 const mark='field-'+randomUUID().slice(0,8),series=await create('series',null,mark),root='/admin/series/'+series;
 const glyph={id:randomUUID(),glyph:'a',pronunciation:'a',canStart:true,canEnd:true,nextIds:[]},noun={id:randomUUID(),name:'noun',description:'existing class'};
 const lang=await create('language',series,mark+'-language','',{characters:JSON.stringify([glyph]),wordClasses:JSON.stringify([noun])});
 const sense={id:randomUUID(),partOfSpeechId:noun.id,definition:'retained definition',etymologies:[]};
 const word=await create('word',lang,mark+'-word','',{meanings:JSON.stringify([sense])});
 for(const id of [series,lang,word])await publish(id);
 const saved=locale==='ja'?'下書きを保存しました。':'Draft saved.';
 const open=async(path,id)=>{
 const page=await author.newPage();await page.setViewportSize({width:390,height:844});page.setDefaultTimeout(15000);const writes=[];
 page.on('request',r=>{if(new URL(r.url()).pathname==='/api/admin/nodes/'+id&&r.method()==='PATCH')writes.push(r.postData())});
 await page.goto(base+root+path);await ready(page);
 const form=page.locator('.studio-editor > form');await form.waitFor();return {page,form,writes};
 };
 const observations=[]; const labels=locale==='ja'?{glyph:'文字・表記',class:'品詞名',origin:'語源の説明'}:{glyph:'Character or spelling',class:'Name of part of speech',origin:'Etymology note'};
 const {page,form,writes}=await open('/dictionaries/languages/'+lang+'/edit',lang);
 const original=await get(lang),glyphField=form.locator('.language-structure input[data-field="glyph"]').first(),classField=form.locator('.language-structure input[data-field="class-name"]').first(),description=form.locator('.language-structure textarea[data-field="description"]').first();
 await description.fill('retained changed description');
 for(const [kind,field,correct] of [['glyph',glyphField,'b'],['class',classField,'verb']]){
 for(const bad of ['', '   ']){
  await field.fill(bad);const count=writes.length;
  const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/admin/nodes/'+lang&&r.request().method()==='PATCH',{timeout:3000}).catch(()=>null);
  await form.locator('button[type=submit]').click();
  if(bad&&!(await observe(field)).invalid)await response;
  await field.evaluate(el=>new Promise(r=>requestAnimationFrame(()=>r())));
  const state=await observe(field),alerts=await page.locator('main [role=alert]').allTextContents();
  const row={locale,kind,local:state.invalid&&state.focused&&state.description.includes(labels[kind]),noRequest:writes.length===count,retained:await field.inputValue()===bad&&await description.inputValue()==='retained changed description',dbUnchanged:JSON.stringify(await get(lang))===JSON.stringify(original),state,alerts};
  observations.push(row);assert.ok(row.retained&&row.dbUnchanged,JSON.stringify(row));await field.fill(correct);assert.equal((await observe(field)).invalid,false);
 }
 }
 await form.locator('button[type=submit]').click();await page.getByText(saved,{exact:true}).waitFor();
 const after=await get(lang);assert.equal(JSON.parse(after.draft.details.characters)[0].glyph,'b');assert.equal(JSON.parse(after.draft.details.wordClasses)[0].name,'verb');assert.equal(JSON.parse(after.draft.details.wordClasses)[0].description,'retained changed description');assert.deepEqual(after.published,original.published);
 await page.close();
 const w=await open('/dictionaries/words/'+word+'/edit',word),before=await get(word);
 const meaning=w.form.locator('.word-meaning').first();
 await meaning.locator('button').filter({hasText:locale==='ja'?'語源を追加':'Add etymology'}).first().click();
 const origin=meaning.locator('.word-origin').first(),note=origin.locator('textarea'),def=meaning.locator('textarea[data-field="description"]');
 await def.fill('retained edit');await note.fill('   ');
 await w.form.locator('button[type=submit]').click();await w.page.locator('main [role=alert]').first().waitFor();
 const state=await observe(note),alerts=await w.page.locator('main [role=alert]').allTextContents();
 const row={locale,kind:'empty-origin',local:state.invalid&&state.focused&&state.description.toLowerCase().includes(labels.origin.toLowerCase()),noRequest:w.writes.length===0,retained:await note.inputValue()==='   '&&await def.inputValue()==='retained edit',dbUnchanged:JSON.stringify(await get(word))===JSON.stringify(before),state,alerts};observations.push(row);assert.ok(row.retained&&row.dbUnchanged,JSON.stringify(row));
 await note.fill('external etymology');assert.equal((await observe(note)).invalid,false);
 await meaning.locator('button').filter({hasText:locale==='ja'?'語源を追加':'Add etymology'}).first().click();
 await meaning.locator('.word-origin').nth(1).locator('select').first().selectOption(lang);
 await w.form.locator('button[type=submit]').click();await w.page.getByText(saved,{exact:true}).waitFor();
 const wordAfter=await get(word),m=JSON.parse(wordAfter.draft.details.meanings)[0];assert.equal(m.definition,'retained edit');assert.equal(m.etymologies[0].note,'external etymology');assert.equal(m.etymologies[1].languageId,lang);assert.equal(m.etymologies[1].note,'');assert.deepEqual(wordAfter.published,before.published);
 result['出力.欄別修正案内']&&=observations.length===5&&observations.every(x=>x.local);
 result['出力.不正時送信なし']&&=observations.every(x=>x.noRequest);
 result['出力.入力保持']&&=observations.every(x=>x.retained&&x.dbUnchanged);
 console.log('STRUCTURED_FIELDS',JSON.stringify({locale,observations,correctedSave:true,publishedUnchanged:true}));
 await w.page.close();
 }finally{await browser.close()}
 }
 console.log('STRUCTURED_FIELD_OBSERVATIONS',JSON.stringify(result));return result;
}
