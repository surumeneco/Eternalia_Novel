import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';
const equal=(a,b)=>{try{assert.deepEqual(a,b);return true}catch{return false}};
const labels={ja:{create:'新しい意味の品詞',edit:'品詞',empty:'この言語に品詞が登録されていません。',manage:'品詞を管理',saved:'下書きを保存しました。'},en:{create:'Part of speech for new meaning',edit:'Part of speech',empty:'No parts of speech are registered for this language.',manage:'Manage parts of speech',saved:'Draft saved.'}};
export async function observeWordPosFields(){
 const {base,browser,author,create,get,publish,ready,request}=await openFixture();
 const result={'出力.欄別修正案内':true,'出力.不正時送信なし':true,'出力.入力保持':true,'出力.訂正後保存':true,'出力.公開版維持':true,'出力.空意味許容':true,'出力.空マスタ案内':true};
 const check=(name,value,context)=>{if(!value)console.log('POS_FIELD_MISMATCH',name,JSON.stringify(context));result[name]&&=!!value;};
 const inspect=field=>field.evaluate(el=>({invalid:el.getAttribute('aria-invalid')==='true',focused:document.activeElement===el,description:(el.getAttribute('aria-describedby')||'').split(' ').map(id=>document.getElementById(id)?.textContent?.trim()||'').join(' ')}));
 const submit=async(page,form)=>{await form.locator('button[type="submit"]').click();await page.locator('main [role="alert"]').first().waitFor({timeout:12000});};
 try{
  for(const locale of ['ja','en']){
   const m=labels[locale],prefix='pos-field-'+randomUUID().slice(0,8);
   await author.addCookies([{name:'eternalia-ui-language',value:locale,url:base}]);
   const series=await create('series',null,prefix), root='/admin/series/'+series;
   const noun={id:randomUUID(),name:'noun',description:''};
   const lang=await create('language',series,prefix+'-language','',{characters:'[]',wordClasses:JSON.stringify([noun])});
   const empty=await create('language',series,prefix+'-empty','',{characters:'[]',wordClasses:'[]'});
   const senses=[{id:randomUUID(),partOfSpeechId:noun.id,definition:'first definition',etymologies:[]},{id:randomUUID(),partOfSpeechId:noun.id,definition:'second definition',etymologies:[]}];
   const word=await create('word',lang,prefix+'-word','',{meanings:JSON.stringify(senses)});
   for(const id of [series,lang,word])await publish(id);
   const before=await get(word);
   const newPage=async path=>{
     const page=await author.newPage();await page.setViewportSize({width:390,height:844});page.setDefaultTimeout(15000);
     const writes=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/admin/')&&['POST','PATCH','PUT','DELETE'].includes(r.method()))writes.push(r.method()+' '+new URL(r.url()).pathname)});
     await page.goto(base+path);await ready(page);return {page,writes};
   };
   {
    const {page,writes}=await newPage(root+'/create/word/'+lang),form=page.locator('form.create-form');
    await form.waitFor();const title=form.locator('input[data-field="title"]'),pos=form.locator('select'),def=form.locator('textarea[data-field="description"]');
    await title.fill(prefix+'-created');await def.fill('retained new definition');await submit(page,form);
    const state=await inspect(pos);
    check('出力.欄別修正案内',state.invalid&&state.focused&&state.description.includes(m.create),{locale,mode:'create',state});
    check('出力.不正時送信なし',writes.length===0,{locale,mode:'create',writes});
    check('出力.入力保持',await title.inputValue()===prefix+'-created'&&await def.inputValue()==='retained new definition'&&await pos.inputValue()==='',{locale,mode:'create'});
    await pos.selectOption(noun.id);const clear=!(await inspect(pos)).invalid;
    await form.locator('button[type="submit"]').click();await page.waitForURL(url=>url.pathname.includes('/dictionaries/words/')&&url.pathname.endsWith('/edit'));
    const created=(await request('GET','/api/admin/nodes')).find(n=>n.draft.title===prefix+'-created');
    check('出力.訂正後保存',clear&&created&&JSON.parse(created.draft.details.meanings).length===1&&JSON.parse(created.draft.details.meanings)[0].partOfSpeechId===noun.id&&JSON.parse(created.draft.details.meanings)[0].definition==='retained new definition',{locale,mode:'create',clear});
    await page.close();
   }
   {
    const {page,writes}=await newPage(root+'/dictionaries/words/'+word+'/edit'),form=page.locator('.studio-editor > form');
    await form.waitFor();const rows=form.locator('.word-meaning'),first=rows.nth(0).locator('select').first(),second=rows.nth(1).locator('select').first(),def=rows.nth(1).locator('textarea[data-field="description"]');
    await second.selectOption('');await def.fill('retained second definition');await submit(page,form);
    const a=await inspect(first),b=await inspect(second);
    check('出力.欄別修正案内',!a.invalid&&b.invalid&&b.focused&&b.description.includes(m.edit),{locale,mode:'edit',a,b});
    check('出力.不正時送信なし',writes.length===0&&equal(await get(word),before),{locale,mode:'edit',writes});
    check('出力.入力保持',await second.inputValue()===''&&await def.inputValue()==='retained second definition'&&await first.inputValue()===noun.id,{locale,mode:'edit'});
    await second.selectOption(noun.id);const clear=!(await inspect(second)).invalid;
    await form.locator('button[type="submit"]').click();await page.getByText(m.saved,{exact:true}).waitFor();
    const after=await get(word);
    check('出力.訂正後保存',clear&&equal(JSON.parse(after.draft.details.meanings),[senses[0],{...senses[1],definition:'retained second definition'}]),{locale,mode:'edit',clear});
    check('出力.公開版維持',equal(after.published,before.published),{locale});
    await page.close();
   }
   {
    const {page,writes}=await newPage(root+'/create/word/'+empty),form=page.locator('form.create-form');
    await form.waitFor();const title=form.locator('input[data-field="title"]'),pos=form.locator('select'),def=form.locator('textarea[data-field="description"]');
    await title.fill(prefix+'-empty-word');await def.fill('cannot store without class');await submit(page,form);
    const state=await inspect(pos),link=page.getByRole('link',{name:m.manage,exact:true});
    check('出力.空マスタ案内',await pos.isDisabled()&&await page.getByText(m.empty,{exact:true}).count()===1&&await link.getAttribute('href')===root+'/dictionaries/languages/'+empty+'/edit'&&state.invalid&&state.description.includes(m.empty),{locale,state});
    check('出力.不正時送信なし',writes.length===0,{locale,mode:'empty-master',writes});
    check('出力.入力保持',await def.inputValue()==='cannot store without class'&&await title.inputValue()===prefix+'-empty-word',{locale,mode:'empty-master'});
    await def.fill('');await form.locator('button[type="submit"]').click();await page.waitForURL(url=>url.pathname.includes('/dictionaries/words/')&&url.pathname.endsWith('/edit'));
    const node=(await request('GET','/api/admin/nodes')).find(n=>n.draft.title===prefix+'-empty-word');
    check('出力.空意味許容',node&&equal(JSON.parse(node.draft.details.meanings),[]),{locale});
    await page.close();
   }
  }
  console.log('POS_FIELD_OBSERVATIONS',JSON.stringify(result));return result;
 }finally{await browser.close()}
}
