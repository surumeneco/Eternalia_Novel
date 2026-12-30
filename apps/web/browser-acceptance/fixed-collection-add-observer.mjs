import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { adminEditorUrl } from './admin-editor-url.mjs';

/** U02/A-LC01: actual editor controls in disposable author DB/HTTP/Chromium. */
export async function observeFixedCollectionAdd() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL; assert.match(base??'', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const author=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='fixed-add-'+randomUUID();
    async function make(kind,parentId,title,details={}) {
      const r=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title,body:'',details}}});
      assert.equal(r.status(),201,await r.text()); return (await r.json()).id;
    }
    const series=await make('series',null,prefix);
    const language=await make('language',series,prefix+'-language',{characters:'[]',wordClasses:'[]'});
    const page=await author.newPage();
    await page.goto(await adminEditorUrl(page,base,language));
    const structure=page.locator('.language-structure'); await structure.waitFor();
    let empty=true, preserved=true;
    async function verify(group, selector, label, inputSelector, value) {
      const rows=group.locator(selector), buttons=group.getByRole('button',{name:label==='語源を追加'?/意味 1 - 語源を追加$/ : label,exact:true});
      if(await rows.count()===0){empty&&=await buttons.count()===1;await buttons.first().click();}
      const first=rows.first().locator(inputSelector); await first.fill(value);
      const initial=await rows.count();
      if(await buttons.count()!==2){await buttons.last().click();return false;}
      const relation=await buttons.evaluateAll((bs,sel)=>{const rows=Array.from(bs[0].closest('fieldset,section').querySelectorAll(sel));return !!rows.length&&!!(bs[0].compareDocumentPosition(rows[0])&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(rows.at(-1).compareDocumentPosition(bs[1])&Node.DOCUMENT_POSITION_FOLLOWING)},selector);
      if(!relation)return false;
      const sizes=await buttons.evaluateAll(bs=>bs.map(b=>({width:b.clientWidth,height:b.getBoundingClientRect().height,
        parent:b.parentElement.clientWidth,header:!!b.closest('.heading-actions'),icon:!!b.querySelector('i.bi-plus-square')})));
      assert.ok(sizes.every(b=>b.icon && b.height>=44),JSON.stringify(sizes));
      assert.ok(sizes[0].header && Math.abs(sizes[1].width-sizes[1].parent)<5,JSON.stringify(sizes));
      await buttons.first().click(); assert.equal(await rows.count(),initial+1);
      await buttons.last().click(); assert.equal(await rows.count(),initial+2);
      preserved&&=await first.inputValue()===value;
      return true;
    }
    const chars=structure.locator(':scope > fieldset').first(), classes=structure.locator(':scope > fieldset').nth(1);
    const character=await verify(chars,'.symbol-entry','文字を追加','input[data-field="glyph"]','a');
    const pos=await verify(classes,'.symbol-entry','品詞を追加','input[data-field="class-name"]','名詞');
    const storedClass=randomUUID();
    const wordLanguage=await make('language',series,prefix+'-word-language',{characters:'[]',wordClasses:JSON.stringify([{id:storedClass,name:'名詞',description:''}])});
    const word=await make('word',wordLanguage,'a',{meanings:'[]'});
    const wordPage=await author.newPage(); await wordPage.goto(await adminEditorUrl(wordPage,base,word));
    const wordGroup=wordPage.locator('.word-meanings');await wordGroup.waitFor();
    const meaning=await verify(wordGroup,':scope > .word-meaning','意味を追加','textarea[data-field="description"]','意味の保持');
    const firstMeaning=wordGroup.locator(':scope > .word-meaning').first();
    const origin=await verify(firstMeaning,'.word-origin','語源を追加','textarea[data-field="origin-note"]','語源の保持');
    preserved&&=await firstMeaning.locator('textarea[data-field="description"]').inputValue()==='意味の保持';
    preserved&&=await wordGroup.locator(':scope > .word-meaning').nth(1).locator('.word-origin').count()===0;
    // No author save or publication occurs during any add.
    const response=await author.request.get(base+'/api/admin/nodes'); assert.equal(response.status(),200);
    const nodes=await response.json();
    const languageDraft=nodes.find(n=>n.id===language).draft.details, wordDraft=nodes.find(n=>n.id===word).draft.details;
    preserved&&=JSON.parse(languageDraft.characters).length===0&&JSON.parse(languageDraft.wordClasses).length===0&&JSON.parse(wordDraft.meanings).length===0;
    const result={'出力.文字追加':character,'出力.品詞追加':pos,'出力.意味追加':meaning,'出力.語源追加':origin,'出力.既存入力保持':preserved,'出力.空集合の単一入口':empty};
    console.log('fixed collection add observed',JSON.stringify(result));return result;
  } finally { await browser.close(); }
}
