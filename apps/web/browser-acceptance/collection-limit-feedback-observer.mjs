import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { adminEditorUrl } from './admin-editor-url.mjs';

/** A-CW05: verify the real editor at and beyond each former collection boundary. */
export async function observeCollectionLimitFeedback() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL; assert.match(base??'', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const author=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='limit-'+randomUUID();
    async function make(kind,parentId,title,details={}) {
      const r=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title,body:'',details}}});
      assert.equal(r.status(),201,await r.text());return (await r.json()).id;
    }
    const series=await make('series',null,prefix);
    const chars=Array.from({length:120},(_,i)=>({id:randomUUID(),glyph:String.fromCodePoint(0x4e00+i),pronunciation:'',canStart:true,canEnd:true,nextIds:[]}));
    const classes=Array.from({length:50},(_,i)=>({id:randomUUID(),name:'品詞'+i,description:''}));
    const language=await make('language',series,prefix+'-language',{characters:JSON.stringify(chars),wordClasses:JSON.stringify(classes)});
    const meanings=Array.from({length:30},(_,i)=>({id:randomUUID(),partOfSpeechId:classes[0].id,definition:'意味'+i,etymologies:i===0?Array.from({length:12},(_,j)=>({id:randomUUID(),note:'語源'+j})):[]}));
    const word=await make('word',language,prefix+'-word',{meanings:JSON.stringify(meanings)});
    const page=await author.newPage();
    let preserved=true;
    async function verify(group,selector,max,add,remove,keepInput){
      const rows=group.locator(selector), buttons=group.getByRole('button',{name:add==='語源を追加'?/意味 1 - 語源を追加$/ : add,exact:true});
      await rows.nth(max-1).waitFor();assert.equal(await rows.count(),max);
      assert.equal(await buttons.count(),2);
      const kept=await rows.first().locator(keepInput).inputValue();
      for(const button of [buttons.first(), buttons.last()]){
        await button.click();
        await rows.nth(max).waitFor();
        assert.equal(await rows.count(),max+1);
        await rows.last().getByRole('button',{name:new RegExp(remove+'$')}).click();
        await group.page().locator('dialog[open] .dialog-confirm').click();
        await rows.nth(max).waitFor({state:'detached'});
        preserved&&=await rows.first().locator(keepInput).inputValue()===kept;
      }
      return await buttons.first().isEnabled() && await buttons.last().isEnabled();
    }
    await page.goto(await adminEditorUrl(page,base,language));
    const structure=page.locator('.language-structure');await structure.waitFor();
    const c=await verify(structure.locator(':scope > fieldset').first(),'.symbol-entry',120,'文字を追加','文字を削除','input[data-field="glyph"]');
    const p=await verify(structure.locator(':scope > fieldset').nth(1),':scope > .symbol-entry',50,'品詞を追加','品詞を削除','input[data-field="class-name"]');
    const wordPage=await author.newPage();await wordPage.goto(await adminEditorUrl(wordPage,base,word));
    const wordGroup=wordPage.locator('.word-meanings');await wordGroup.waitFor();
    const m=await verify(wordGroup,':scope > .word-meaning',30,'意味を追加','意味を削除','textarea[data-field="description"]');
    const o=await verify(wordGroup.locator(':scope > .word-meaning').first(),':scope > .word-origin',12,'語源を追加','語源を削除','textarea[data-field="origin-note"]');
    preserved&&=await wordGroup.locator(':scope > .word-meaning').nth(1).locator('.word-origin').count()===0;
    const response=await author.request.get(base+'/api/admin/nodes');assert.equal(response.status(),200);const nodes=await response.json();
    const savedLanguage=nodes.find(n=>n.id===language).draft.details,savedWord=nodes.find(n=>n.id===word).draft.details;
    preserved&&=JSON.stringify(JSON.parse(savedLanguage.characters))===JSON.stringify(chars)&&JSON.stringify(JSON.parse(savedLanguage.wordClasses))===JSON.stringify(classes)&&JSON.stringify(JSON.parse(savedWord.meanings))===JSON.stringify(meanings);
    const result={'出力.文字の追加と削除':c,'出力.品詞の追加と削除':p,'出力.意味の追加と削除':m,'出力.語源の追加と削除':o,'出力.他の集合と保存済み入力を保持':preserved};
    console.log('collection edits observed',JSON.stringify(result));return result;
  } finally {await browser.close();}
}
