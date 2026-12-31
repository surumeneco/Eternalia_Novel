import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function observeFormControlConsistency(action) {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const reader='/series/'+f.seriesA, admin='/admin/series/'+f.seriesA;
  const browser=await chromium.launch({headless:true});
  const selector='input:not([type]),input[type="text"],input[type="search"],input[type="number"],input[type="datetime-local"],select,textarea';
  const routes=[
    ['/search?series='+f.seriesA,'.search-filters'],
    [reader+'/settings/'+f.category,'.domain-filters'],
    [reader+'/dictionaries/'+f.language,'.domain-filters'],
    [admin+'/settings/tips','.grid-filters'],
    [admin+'/publication','.publication-filters'],
    ['/admin/masters/classifications','.master-table'],
    [admin+'/masters/tags','.master-table'],
    [admin+'/memos','.memo-grid'],
    [admin+'/settings/categories/'+f.category+'/edit','.studio-editor'],
    [admin+'/settings/tips/'+f.tip+'/edit','.studio-editor'],
    [admin+'/timeline/events/'+f.event+'/edit','.studio-editor'],
    [admin+'/stories/chapters/'+f.chapter+'/edit','.studio-editor'],
    [admin+'/dictionaries/languages/'+f.language+'/edit','.studio-editor'],
    [admin+'/dictionaries/words/'+f.word+'/edit','.studio-editor']
  ];
  const records=[];
  const color=s=>s.match(/[\d.]+/g)?.slice(0,3).map(Number)??[];
  const luminance=s=>color(s).map(x=>{const n=x/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>{const [x,y]=[luminance(a),luminance(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
  try {
    const context=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:900}});
    await context.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await context.newPage();
    const settle=async()=>{
      await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      await page.waitForLoadState('networkidle');
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    };
    for(const width of [1280,320]){
      await page.setViewportSize({width,height:900});
      for(const [path,scope] of routes){
        const response=await page.goto(base+path);assert.equal(response.status(),200,path);
        if(scope === '.master-table') await page.getByRole('button',{name:/新規入力$/}).click();
        await page.locator('main '+scope).first().waitFor();
        await settle();
        const trigger=page.locator('main .reference-trigger');
        if(await trigger.isVisible()){
          await trigger.click();
          await page.locator('dialog.reference-pane[open] input[type=search]').waitFor();
        }
        const advanced=page.locator('main details.advanced-filters:not([open]) > summary');
        if(await advanced.count())await advanced.first().click();
        if(path.endsWith('/memos')){
          const button=page.locator('main .memo-actions button').first();
          await button.click();await page.locator('main .memo-editor textarea').waitFor();
        }
        const r=await page.locator('main '+scope).first().evaluate((el,selector)=>{
          return [...el.querySelectorAll(selector)].filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&!e.matches('.manuscript-body')&&getComputedStyle(e).opacity!=='0').map(e=>{
            const s=getComputedStyle(e),label=e.parentElement?.matches('label')?e.parentElement:null;
            const rect=e.getBoundingClientRect(),p=label?.getBoundingClientRect();
            return {tag:e.tagName,type:e.type,appearance:[s.backgroundColor,s.color,s.borderTopWidth,s.borderTopStyle,s.borderTopColor,s.borderRadius,s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft],
              border:s.borderTopColor,bg:s.backgroundColor,fg:s.color,height:rect.height,margin:label&&!e.closest('.page-controls,.schedule-field')?s.marginTop:null,
              within:!p||rect.width<=p.width+1,disabled:e.disabled,compact:!!e.closest('.page-controls,.schedule-field')};
          });
        },selector);
        assert.ok(r.length>0,'No visible form control: '+path+' width='+width);
        records.push({path,width,fields:r});
      }
    }
    await page.setViewportSize({width:1280,height:900});
    await page.goto(base+admin+'/settings/tips/'+f.tip+'/edit');await page.locator('main .studio-editor input[required][data-field="title"]').first().waitFor();await settle();
    const title=page.locator('main .studio-editor input[required][data-field="title"]').first();
    const prior=await title.inputValue();await title.fill('');await title.evaluate(e=>e.reportValidity());
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const error=await title.evaluate(e=>{
      const id=e.getAttribute('aria-describedby');
      return {invalid:e.getAttribute('aria-invalid')==='true',message:!!id&&!!document.getElementById(id)?.textContent.trim()};
    });
    const empty = await title.inputValue();
    await title.fill(prior);
    await title.focus();const focus=await title.evaluate(e=>{const s=getComputedStyle(e);return s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2});
    const vals=records.flatMap(r=>r.fields);
    const shapes=new Set(vals.map(x=>JSON.stringify(x.appearance)));
    const gaps=new Set(vals.map(x=>x.margin).filter(x=>x!==null));
    const result={
      '出力.同役割の枠と余白':shapes.size===1&&vals.every(x=>x.height>=44),
      '出力.入力境界の視認性':vals.every(x=>contrast(x.border,x.bg)>=3&&contrast(x.fg,x.bg)>=4.5),
      '出力.ラベル間隔':gaps.size===1&&[...gaps].every(x=>parseFloat(x)>0),
      '出力.狭幅収容':records.filter(x=>x.width===320).every(x=>x.fields.every(f=>f.within)),
      '出力.入力状態維持':error.invalid&&error.message&&focus&&await title.inputValue()===prior
    };
    console.log('form control evidence',JSON.stringify({records,shapes:[...shapes],gaps:[...gaps],error,focus}));
    if (action) {
      for (const [field,ok] of Object.entries(result)) assert.ok(ok,field);
      if (action === '空欄を検証') {
        return { '出力.値あり':!!empty, '出力.必須エラー':error.invalid, '出力.エラー説明':error.message };
      }
      assert.equal(action, '再入力');
      await title.evaluate(e => e.reportValidity());
      await settle();
      return await title.evaluate(e => {
        const ids = (e.getAttribute('aria-describedby') || '').split(/\s+/);
        return { '出力.値あり':!!e.value, '出力.必須エラー':e.getAttribute('aria-invalid') === 'true',
          '出力.エラー説明':ids.some(id => !!document.getElementById(id)?.textContent.trim()) };
      });
    }
    console.log('form control observed',JSON.stringify(result));return result;
  } finally {await browser.close();}
}
