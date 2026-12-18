import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export function createDriver() {
  let browser, base, fixture;
  return {
    async prepare() {
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
      assert.notEqual(process.env.NODE_ENV,'production');
      base=process.env.HTTP_BASE_URL; assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
      fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
      assert.ok(fixture.seriesA&&fixture.seriesB&&fixture.authorToken);
      browser=await chromium.launch({headless:true});
    },
    async observeState(){return {};},
    async trigger(name){
      try {
        assert.equal(name,'文脈表示');
        const pc=await browser.newContext({viewport:{width:1280,height:900}});
        const mobile=await browser.newContext({viewport:{width:390,height:844}});
        const anon=await pc.newPage(); const phone=await mobile.newPage();
        const goto=async(page,path)=>{const r=await page.goto(base+path);assert.equal(r?.status(),200);await page.locator('main h1').first().waitFor();await page.locator('.locale-switch:not([disabled])').waitFor();};
        const links=page=>page.locator('#global-navigation a').evaluateAll(es=>es.map(e=>e.getAttribute('href')));
        const areas=['','/stories','/settings','/dictionaries','/timeline'];
        const hasAreas=(paths,root)=>areas.every(a=>paths.includes(root+a));
        await goto(anon,'/');
        const desktopLogin=await anon.locator('#global-navigation a[href="/login"]').isVisible();
        const initial=await links(anon);
        await goto(phone,'/'); await phone.locator('.nav-toggle').click();
        const mobileLogin=await phone.locator('#global-navigation a[href="/login"]').isVisible();
        const anonPhone=await links(phone);
        const anonNoAdmin=[...initial,...anonPhone].every(p=>!p.startsWith('/admin'));
        const readerRoot='/series/'+fixture.seriesA;
        await goto(anon,readerRoot);
        const readerLinks=await links(anon);
        const author=await browser.newContext({viewport:{width:1280,height:900}});
        await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
        const page=await author.newPage();const adminRoot='/admin'+readerRoot;
        await goto(page,adminRoot+'?series='+fixture.seriesB);
        const adminLinks=await links(page);
        await goto(page,adminRoot+'/stories?series='+fixture.seriesB);
        const childLinks=await links(page);
        await goto(page,readerRoot);
        const returnLinks=await links(page);
        const validAdmin=paths=>hasAreas(paths,adminRoot)&&paths.includes('/admin')&&paths.every(p=>!p.startsWith('/series/')&&!p.includes(fixture.seriesB))&&!paths.includes('/login');
        const observation={'出力.PCログイン':desktopLogin,'出力.携帯ログイン':mobileLogin,'出力.管理経路':validAdmin(adminLinks)&&validAdmin(childLinks),'出力.公開経路':hasAreas(readerLinks,readerRoot)&&hasAreas(returnLinks,readerRoot)&&initial.every(p=>!p.startsWith('/series/')),'出力.匿名管理非表示':anonNoAdmin&&readerLinks.every(p=>!p.startsWith('/admin'))};
        console.log('A-IA01/09 actual navigation',JSON.stringify(observation),JSON.stringify({initial,adminLinks,childLinks}));return observation;
      } finally{await browser.close();}
    }
  };
}
