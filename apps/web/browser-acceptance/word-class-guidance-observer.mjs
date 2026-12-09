import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';
const eq=(a,b)=>{try{assert.deepEqual(a,b);return true;}catch{return false;}};
const messages={
 ja:{old:"品詞は所属言語の品詞マスタから設定してください。マスタ未登録の品詞は入力できません。",note:"この言語に品詞が登録されていません。",manage:"品詞を管理",add:"意味を追加",cancel:"キャンセル",save:"下書きを保存",create:"作成",saved:"下書きを保存しました。公開版は変更されていません。"},
 en:{old:"Define a part of speech in this language's master list before selecting it. Unregistered classes cannot be entered.",note:"No parts of speech are registered for this language.",manage:"Manage parts of speech",add:"Add meaning",cancel:"Cancel",save:"Save draft",create:"Create",saved:"Draft saved. The published version has not changed."}
};
export async function observeWordClassGuidance(){
 const {base,browser,author,create,get,publish,ready}=await openFixture();
 const rows=[];
 try{
  for(const [locale,width] of [['ja',320],['en',1280]]){
   const m=messages[locale],p='word-class-guidance-'+randomUUID().slice(0,8);
   await author.addCookies([{name:'eternalia-ui-language',value:locale,url:base}]);
   const root=await create('series',null,p);
   const empty=await create('language',root,p+'-empty','',{characters:'[]',wordClasses:'[]'});
   const word=await create('word',empty,p+'-empty-word','',{meanings:'[]'});
   const pos={id:randomUUID(),name:'noun',description:'noun-description'};
   const full=await create('language',root,p+'-full','',{characters:'[]',wordClasses:JSON.stringify([pos])});
   const meaning={id:randomUUID(),partOfSpeechId:pos.id,definition:'original-definition',etymologies:[]};
   const normal=await create('word',full,p+'-normal','',{meanings:JSON.stringify([meaning])});
   for(const id of [root,empty,word,full,normal])await publish(id);
   const before=await get(word),normalBefore=await get(normal);
   const path='/admin/series/'+root+'/dictionaries/words/'+word+'/edit',target='/admin/series/'+root+'/dictionaries/languages/'+empty+'/edit',newPath='/admin/series/'+root+'/create/word/'+empty;
   const page=await author.newPage();await page.setViewportSize({width,height:844});page.setDefaultTimeout(12000);
   const goto=async(url)=>{assert.equal((await page.goto(base+url)).status(),200);await ready(page);};
   const note=()=>page.getByText(m.note,{exact:true});
   const oldNote=()=>page.getByText(m.old,{exact:true});
   const count=async()=>await note().count()+await oldNote().count();
   const link=()=>page.getByRole('link',{name:m.manage,exact:true});
   const writes=[];page.on('request',r=>{if(['POST','PATCH','DELETE','PUT'].includes(r.method())&&r.url().includes('/api/admin/'))writes.push(r.url());});
   await goto(path);const section=page.locator('.word-meanings');await section.waitFor();
   const emptyCount=await count(),initialLink=await link().count();
   for(let i=0;i<3;i++)await section.getByRole('button',{name:m.add,exact:true}).first().click();
   const senses=section.locator('.word-meaning');assert.equal(await senses.count(),3);
   const fields=senses.locator('textarea[maxlength="2000"]');await fields.first().fill('unsaved-definition');
   const repeatedCount=await count(),disabled=await senses.locator('select').evaluateAll(els=>els.length===3&&els.every(el=>el.disabled));
   const current=await get(word);const noWrite=eq(current,before)&&writes.length===0;
   const hasEditLink=await link().count()===1&&await link().getAttribute('href')===target;
   let cancelPreserved=false,arrived=false;
   if(hasEditLink){
    await link().click();const dialog=page.getByRole('dialog');await dialog.waitFor();
    await dialog.getByRole('button',{name:m.cancel,exact:true}).click();await dialog.waitFor({state:'hidden'});
    cancelPreserved=page.url()===base+path&&await fields.first().inputValue()==='unsaved-definition'&&await senses.count()===3;
    // A second visit with no unsaved edits verifies the canonical management target.
    await page.reload();await ready(page);await section.waitFor();await link().click();await page.waitForURL(base+target);
    await page.locator('.language-structure').waitFor();arrived=true;
   }
   await goto(newPath);const createForm=page.locator('main form').filter({has:page.locator('textarea[maxlength="2000"]')}).first();await createForm.waitFor();
   const createCount=await count(),createLink=await link().count()===1&&await link().getAttribute('href')===target;
   const createDisabled=await createForm.locator('select:disabled').count()>=1;
   if(createLink){
    await createForm.locator('input[maxlength="150"]').fill('unsaved-new-spelling');
    await link().click();const dialog=page.getByRole('dialog');await dialog.waitFor();await dialog.getByRole('button',{name:m.cancel,exact:true}).click();await dialog.waitFor({state:'hidden'});
    cancelPreserved=cancelPreserved&&page.url()===base+newPath&&await createForm.locator('input[maxlength="150"]').inputValue()==='unsaved-new-spelling';
   }
   await goto('/admin/series/'+root+'/dictionaries/words/'+normal+'/edit');await page.locator('.word-meaning').first().waitFor();
   const registeredSelect=page.locator('.word-meaning').first().locator('select').first();
   const registeredOk=await count()===0&&await link().count()===0&&await registeredSelect.inputValue()===pos.id&&await registeredSelect.isEnabled();
   await page.locator('.word-meaning textarea[maxlength="2000"]').fill('changed-definition');
   await page.getByRole('button',{name:m.save,exact:true}).click();await page.getByText(m.saved,{exact:true}).waitFor();
   const normalAfter=await get(normal);
   const saved=JSON.parse(normalAfter.draft.details.meanings)[0];
   const persisted=eq(saved,{...meaning,definition:'changed-definition'})&&eq(normalAfter.published,normalBefore.published);
   const invalid=await author.request.patch(base+'/api/admin/nodes/'+word,{headers:{Origin:base},data:{expectedRevision:before.revision,content:{...before.draft,details:{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:'',definition:'invalid',etymologies:[]}])}}}});
   const rejection=invalid.status()===400&&eq(await get(word),before);
   rows.push({locale,width,emptyCount,repeatedCount,initialLink,createCount,hasEditLink,createLink,disabled,createDisabled,noWrite,cancelPreserved,arrived,registeredOk,persisted,rejection});
   await page.close();
  }
  const result={'出力.案内一箇所':rows.every(r=>r.emptyCount===1&&r.repeatedCount===1&&r.createCount===1),'出力.管理導線':rows.every(r=>r.initialLink===1&&r.hasEditLink&&r.createLink&&r.arrived),'出力.必須制約維持':rows.every(r=>r.disabled&&r.createDisabled&&r.noWrite&&r.rejection),'出力.未保存保護':rows.every(r=>r.cancelPreserved),'出力.登録済み選択維持':rows.every(r=>r.registeredOk&&r.persisted)};
  console.log('word class guidance evidence',JSON.stringify(rows));console.log('word class guidance observed',JSON.stringify(result));return result;
 }finally{await browser.close();}
}
