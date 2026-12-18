import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

// Observe the real authorized page against the independent seed fixture.
// Do not infer a rendered heading or an action destination from implementation code.
export function createDriver() {
  let browser, page, base, fixture;
  return {
    async prepare() {
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
      assert.notEqual(process.env.NODE_ENV, 'production');
      base = process.env.HTTP_BASE_URL;
      assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
      fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
      assert.ok(fixture.seriesA && fixture.authorToken && fixture.prefix);
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({viewport: {width: 390, height: 844}});
      await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
      page = await context.newPage();
    },
    async observeState() { return {}; },
    async trigger(name) {
      try {
        assert.equal(name,'管理ページ表示');
        const root = '/admin/series/' + fixture.seriesA;
        const title = fixture.prefix + '-world-A';
        const response = await page.goto(base + root);
        assert.equal(response?.status(), 200);
        assert.equal(new URL(page.url()).pathname, root);
        await page.locator('main .admin-areas').waitFor();
        const observation = await page.locator('main').evaluate((main,{root,title})=>{
          const heading = Array.from(main.querySelectorAll('h1'));
          const breadcrumbs = main.querySelector('nav.topic-path');
          const crumbs = Array.from(breadcrumbs?.querySelectorAll('ol > li') ?? []);
          const ancestors = crumbs.slice(0,-1).map(li=>li.querySelector('a')?.getAttribute('href'));
          const current = crumbs.at(-1);
          const correctCrumb = current?.textContent.trim()===title;
          const currentLink = !!current?.querySelector('a[href]');
          const currentPage = !!current?.querySelector('[aria-current="page"]');
          const editLinks = Array.from(main.querySelectorAll('a[href$="/edit"]'));
          const edit = editLinks[0];
          const headingRow = heading[0]?.parentElement;
          return {
            '出力.主見出し': heading.length===1 && heading[0].textContent.trim()===title ? '対象シリーズ名' : heading.length===1 && heading[0].textContent.trim()==='管理ホーム' ? '汎用名' : 'その他',
            '出力.祖先経路': !breadcrumbs || ancestors.length<3 ? '不足' : JSON.stringify(ancestors)===JSON.stringify(['/','/admin','/admin/series']) ? '正規階層' : '不一致',
            '出力.現在地': !current ? '不足' : !correctCrumb ? '不一致' : currentLink ? '対象名リンク' : currentPage ? '対象名非リンク' : '不足',
            '出力.主操作': editLinks.length===0 ? 'なし' : editLinks.length>1 ? '重複' : edit?.getAttribute('href')===root+'/edit' && headingRow?.contains(edit) ? '対象編集' : '他対象編集',
          };
        },{root,title});
        console.log('A-IA02/03 actual series management context', JSON.stringify(observation));
        return observation;
      } finally {await browser.close();}
    }
  };
}
