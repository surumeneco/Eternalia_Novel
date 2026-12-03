import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export function createDriver(){
  let browser,page,base,fixture;
  return {
    async prepare(){
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');assert.notEqual(process.env.NODE_ENV,'production');
      base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
      fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));assert.ok(fixture.seriesA&&fixture.seriesB&&fixture.authorToken);
      browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:900}});
      await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);page=await context.newPage();
    },
    async observeState(){return {};},
    async trigger(name){
      try{
        assert.equal(name,'文脈表示');const root='/admin/series/'+fixture.seriesA;
        const open=async(q)=>{const r=await page.goto(base+root+'/publication'+q);assert.equal(r?.status(),200);await page.locator('.publication-row').first().waitFor();};
        const ids=()=>page.locator('.publication-row input[type=checkbox]').evaluateAll(es=>es.map(e=>e.value));
        await open('?series='+fixture.seriesB+'&target='+fixture.languageB);
        const first=await ids();
        const noSelector=await page.getByLabel('シリーズを選択',{exact:true}).count()===0;
        const section=page.getByLabel('領域',{exact:true});const options=await section.locator('option').evaluateAll(es=>es.map(e=>e.value));
        const actual=new Map();
        for(const [area,id] of [['stories',fixture.chapter],['tips',fixture.tip],['dictionaries',fixture.word],['timeline',fixture.event]]){
          await section.selectOption(area);const rows=await ids();actual.set(area,rows.includes(id)&&!rows.includes(fixture.languageB)&&!rows.includes(fixture.seriesA)&&!rows.includes(fixture.seriesB));
        }
        const eventPath=await page.locator('.publication-row').filter({has:page.locator('input[value="'+fixture.event+'"]')}).locator('.publication-path').innerText();
        const crumbs=await page.locator('main nav.topic-path a').evaluateAll(es=>es.map(e=>e.getAttribute('href')));
        const back=await page.locator('main a[href="'+root+'"]').count();
        await open('?series='+fixture.seriesB+'&target='+fixture.word);
        const targeted=await ids();
        const observation={'出力.再選択なし':noSelector,'出力.系列行なし':!options.includes('series')&&!first.includes(fixture.seriesA)&&!first.includes(fixture.seriesB),'出力.四領域':Array.from(actual.values()).every(Boolean),'出力.親経路':eventPath===fixture.prefix+'-visible-period','出力.戻り先':JSON.stringify(crumbs)===JSON.stringify(['/','/admin','/admin/series',root])&&back>=2,'出力.系列固定':first.includes(fixture.chapter)&&first.includes(fixture.word)&&!first.includes(fixture.languageB)&&targeted.includes(fixture.word)&&!targeted.includes(fixture.languageB)&&await page.getByLabel('領域',{exact:true}).inputValue()==='dictionaries'};
        console.log('A-IA04/06 actual publication context',JSON.stringify(observation),JSON.stringify({options,first,eventPath,crumbs,back}));return observation;
      }finally{await browser.close();}
    }
  };
}
