import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
const require = createRequire(import.meta.url);
require('reflect-metadata');
const { PostgresLibraryService } = require(resolve(process.cwd(), 'apps/api/dist/postgres-library.service.js'));
const { createNode, editNode, publishNode, setVisibility, newLibrary } = require('@eternalia/contracts');
const paths = {
  chapter: ['volume','part','chapter'], tip:['category','tip'], tipSection:['category','tip','tipSection'],
  word:['language','word'], grammar:['language','grammar'], event:['periodization','event'],
};
const labels = {chapter:'章',tip:'設定',tipSection:'設定項目',word:'単語',grammar:'文法',event:'出来事'};
const kindFromLabel = value => Object.keys(labels).find(key => labels[key] === value) ?? null;
export function createDriver() {
  let browser, page, leafId, seriesId, title;
  async function text(locator) { return await locator.count() === 1 && await locator.isVisible() ? await locator.textContent() : null; }
  async function epoch(locator) {
    if (await locator.count() !== 1 || !(await locator.isVisible())) return null;
    const value = await locator.getAttribute('datetime');
    return value === null || !Number.isFinite(Date.parse(value)) ? null : Date.parse(value);
  }
  return {
    async prepare(_pre, input) {
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
      assert.notEqual(process.env.NODE_ENV, 'production');
      const database = new URL(process.env.DATABASE_URL);
      assert.equal(database.hostname, '127.0.0.1');
      assert.match(database.pathname, /^\/eternalia_locale$/);
      assert.match(process.env.HTTP_BASE_URL || '', /^http:\/\/127\.0\.0\.1:\d+$/);
      const now = Date.now();
      assert.ok(input['入力.公開開始'] <= now && input['入力.公開版更新'] <= now);
      const kind = input['入力.種別'];
      assert.ok(paths[kind]);
      const store = new PostgresLibraryService();
      try {
        await store.mutate(existing => {
          assert.equal(existing.nodes.length, 0, 'refuse to seed a nonempty database');
          let library = newLibrary();
          seriesId = randomUUID();
          library = createNode(library,{id:seriesId,kind:'series',content:{title:input['入力.所属名'],body:'',details:{}},now:0});
          library = publishNode(library,seriesId,1,0);
          let parentId = seriesId;
          for (const nextKind of paths[kind]) {
            const id = randomUUID();
            title = 'CAT metadata '+nextKind+' '+id.slice(0,8);
            library = createNode(library,{id,kind:nextKind,parentId,content:{title,body:'',details:{}},now:0});
            library = publishNode(library,id,1,nextKind===kind ? input['入力.公開版更新'] : 0);
            parentId=id;
          }
          leafId=parentId;
          library=setVisibility(library,leafId,1,true,input['入力.公開開始'],now);
          library=editNode(library,seriesId,1,{title:'unpublished series draft',body:'',details:{}},now);
          library=editNode(library,leafId,2,{title:'unpublished item draft',body:'',details:{}},now);
          return library;
        });
      } finally { await store.onModuleDestroy(); }
      browser = await chromium.launch({headless:true});
      try { page=await browser.newPage({viewport:{width:1280,height:900}}); }
      catch(error) { await browser.close(); throw error; }
    },
    async observeState() {return {};},
    async trigger(trigger) {
      try {
        assert.equal(trigger,'公開項目の表示');
        const response = await page.request.get(process.env.HTTP_BASE_URL+'/api/public/recent');
        assert.equal(response.status(),200);
        const recent = await response.json();
        const row = recent.find(node=>node.id===leafId);
        assert.ok(row,'published fixture must be present in actual recent API');
        assert.equal(row.seriesId,seriesId);
        assert.equal(row.content.title,title);
        const rendered=await page.goto(process.env.HTTP_BASE_URL+'/search');
        assert.equal(rendered?.status(),200);
        await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        assert.equal(await page.locator('html').getAttribute('lang'),'ja');
        const link=page.locator('#updates-aside').getByRole('link',{name:title,exact:true});
        await link.waitFor();
        const item=link.locator('xpath=ancestor::li[1]');
        const output={
          '出力.API所属名':row.seriesTitle??null,
          '出力.API種別':row.kind??null,
          '出力.API公開開始':row.publicSince??null,
          '出力.API公開版更新':row.publishedAt??null,
          '出力.表示所属名':await text(item.locator('.recent-series-name')),
          '出力.表示種別':kindFromLabel(await text(item.locator('.recent-kind'))),
          '出力.表示公開開始':await epoch(item.locator('.recent-public-start time')),
          '出力.表示公開版更新':await epoch(item.locator('.recent-public-update time')),
        };
        console.log('A-X02 metadata actual API and DOM observation:',JSON.stringify(output));
        return output;
      } finally { await browser.close(); }
    },
  };
}
