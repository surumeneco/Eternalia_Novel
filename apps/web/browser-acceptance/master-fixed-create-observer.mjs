import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

/** A-MT05: actual scoped tag / classification catalog, disposable HTTP + DB. */
export async function observeMasterFixedCreate() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.notEqual(process.env.NODE_ENV, 'production');
  const base = process.env.HTTP_BASE_URL;
  assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
  const browser = await chromium.launch({headless: true});
  try {
    const context = await browser.newContext({locale: 'ja-JP', viewport: {width: 390, height: 844}});
    await context.addCookies([{name:'eternalia_author', value:fixture.authorToken, url:base, httpOnly:true, sameSite:'Lax'}]);
    const result = {}; let unique = true, preserved = true, persisted = true;
    for (const type of ['tags', 'classifications']) {
      const tag = type === 'tags', key = tag ? 'group' : 'kind';
      const route = tag ? `/admin/series/${fixture.seriesA}/masters/tags` : '/admin/masters/classifications';
      const api = base + '/api' + route, token = 'fixed-' + randomUUID(), headers = {Origin:base};
      const create = await context.request.post(api,{headers, data:{[key]:tag?'tip':token, name:'元の項目', ...(tag ? {} : {value:'元の値'}), order:1}});
      assert.equal(create.status(),201,await create.text()); const original = await create.json();
      const page = await context.newPage(); page.setDefaultTimeout(15000);
      await page.goto(base + route);
      const table = page.locator('.master-table'); await table.waitFor();
      const row=table.locator('tr[data-master="'+original.id+'"]');
      await row.locator('.master-toggle').click();
      await page.getByRole('button',{name:/新規入力$/}).click();
      const name = table.getByLabel('新規名称',{exact:true});
      const add = table.getByRole('button',{name:'保存',exact:true});
      const position = () => name.evaluate(el=>el.closest('tr') === el.closest('tbody').firstElementChild);
      const before = await position(); unique &&= await name.count() === 1 && await add.count() === 1;
      const originalName = table.getByLabel('名称',{exact:true});
      await row.getByLabel('名称',{exact:true}).fill('未保存の変更');
      if(tag)await table.getByLabel('新規タグ用途').selectOption('memo');
      else await table.getByLabel('新規区分種別').fill(token+'-new');
      await name.fill('追加された項目');
      if (!tag) await table.getByLabel('新規区分値',{exact:true}).fill('新規の値');
      await table.getByLabel('新規表示順',{exact:true}).fill('2');
      await add.click(); await page.getByText('項目を追加しました。',{exact:true}).waitFor();
      await page.getByRole('button',{name:/新規入力$/}).click();
      const after = await position(); unique &&= await name.count() === 1 && await add.count() === 1;
      preserved &&= await originalName.evaluateAll(nodes=>nodes.some(el=>el.value==='未保存の変更'));
      const response = await context.request.get(api); assert.equal(response.status(),200);
      const rows = await response.json();
      const saved = rows.find(x=>x.id===original.id), added = rows.filter(x=>x[key]===(tag?'memo':token+'-new')&&x.name==='追加された項目');
      persisted &&= JSON.stringify(saved)===JSON.stringify(original)&&added.length===1&&added[0].order===2&&(tag||added[0].value==='新規の値');
      result[tag?'出力.タグ固定追加':'出力.区分固定追加']=before&&after;
      await page.close();
    }
    Object.assign(result,{'出力.単一入力欄':unique,'出力.他行入力保持':preserved,'出力.追加対象のみ保存':persisted});
    console.log('master fixed create observed',JSON.stringify(result)); return result;
  } finally {await browser.close();}
}
