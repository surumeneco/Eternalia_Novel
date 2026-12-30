import { adminEditorUrl } from './admin-editor-url.mjs';
import { selectUiLanguage } from './ui-language.mjs';
/** CM-08 / AC-59,66,75: live ja/en across writer labels, dictionaries and dates. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;

test('LABEL-01/02/03/04: writer canonical context/kind labels and public fixed dates follow UI language without changing drafts',
 {timeout:90_000},async()=>{
  assert.ok(base?.startsWith('http://127.0.0.1:'));
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await context.newPage();
    const title=fixture.prefix+'-visible-setting';
    await page.goto(await adminEditorUrl(page, base, fixture.tip));
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await page.getByRole('heading',{name:'設定：'+title}).waitFor();
    const contextPath='/admin/series/'+fixture.seriesA+'/settings';
    const breadcrumb=page.locator('main nav.topic-path');
    await breadcrumb.getByRole('link',{name:'設定集',exact:true}).waitFor();
    assert.equal(await breadcrumb.getByRole('link',{name:'設定集',exact:true}).getAttribute('href'),contextPath);
    const input=page.getByRole('textbox',{name:'設定名'});
    await input.fill(title+'-local-unsaved');
    await page.getByRole('button',{name:'設定項目を追加',exact:true}).click();
    const section=page.locator('.section-draft');
    const field=section.getByRole('textbox',{name:'項目名',exact:true});
    await field.fill('   ');
    await section.getByRole('button',{name:'この項目を保存'}).click();
    assert.equal(await field.getAttribute('aria-invalid'),'true');
    assert.equal(await field.evaluate(el=>el===document.activeElement),true);
    const message=section.getByRole('alert');
    assert.equal(await message.innerText(),'項目名を入力してください。');
    assert.equal(await field.getAttribute('aria-describedby'),await message.getAttribute('id'));
    await selectUiLanguage(page, 'en');
    assert.equal(await message.innerText(),'Section name is required.');
    const translated=section.getByRole('textbox',{name:'Section name',exact:true});
    await translated.fill('Section');
    assert.equal(await translated.getAttribute('aria-invalid'),null);
    assert.equal(await translated.getAttribute('aria-describedby'),null);
    assert.equal(await message.count(),0);
    await breadcrumb.getByRole('link',{name:'Worldbuilding',exact:true}).waitFor();
    assert.equal(await breadcrumb.getByRole('link',{name:'Worldbuilding',exact:true}).getAttribute('href'),contextPath);
    await page.getByRole('heading',{name:'Setting：'+title}).waitFor();
    assert.equal(await page.getByRole('textbox',{name:'Setting name'}).inputValue(),
      title+'-local-unsaved','language switch must preserve unsaved author input');
    await selectUiLanguage(page, 'ja');
    await page.getByRole('heading',{name:'設定：'+title}).waitFor();
    assert.equal(await input.inputValue(),title+'-local-unsaved');

    // Do not navigate away without dismissing the intentional unsaved buffer.
    page.once('dialog',dialog=>dialog.accept());
    await page.goto(base+'/series/'+fixture.seriesA+'/dictionaries');
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await page.getByRole('heading',{name:'辞書',exact:true}).waitFor();
    await page.locator('.domain-list').getByRole('link',{name:fixture.prefix+'-visible-language',exact:true}).waitFor();
    await selectUiLanguage(page, 'en');
    await page.getByRole('heading',{name:'Dictionary',exact:true}).waitFor();
    await page.locator('.domain-list').getByRole('link',{name:fixture.prefix+'-visible-language',exact:true}).waitFor();
    assert.ok((await page.locator('main').innerText()).includes(fixture.prefix+'-world-A'),
      'authored series title remains untranslated');

    await page.goto(base+'/');
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await page.getByRole('heading',{name:'Recent updates'}).waitFor();
    const recentDate=page.locator('ol.reader-list time').first();
    await recentDate.waitFor();
    const iso=await recentDate.getAttribute('datetime');
    const en=await recentDate.innerText();
    const instant=Date.parse(iso);
    assert.ok(Number.isFinite(instant), 'publication datetime must be a valid instant');
    const expectedDate=locale=>new Intl.DateTimeFormat(locale,{
      timeZone:'Asia/Tokyo',year:'numeric',month:'short',day:'numeric',
      hour:'2-digit',minute:'2-digit',hour12:false,
    }).format(new Date(instant));
    assert.equal(en,expectedDate('en-US'),'English publication date must show JST');
    await selectUiLanguage(page, 'ja');
    await page.locator('button.locale-switch:not(:disabled)').waitFor();
    assert.equal(await recentDate.getAttribute('datetime'),iso);
    const ja=await recentDate.innerText();
    assert.notEqual(ja,en,'locale formatting should be reactive');
    assert.equal(ja,expectedDate('ja-JP'),'Japanese publication date must show JST');
    await context.close();
  } finally {await browser.close()}
});
