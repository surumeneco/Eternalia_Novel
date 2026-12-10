/** Native keyboard/overflow/focus observation on the real management route and actual site CSS. */
import assert from 'node:assert/strict';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeScroll(){
 const {base,f,browser,author,ready}=await openFixture();
 const result={'出力.表内横移動':true,'出力.領域フォーカス':true,'出力.領域名':true,'出力.編集到達':true,'出力.ページ横はみ出しなし':true};
 try{
  const grid='/admin/series/'+f.seriesA+'/settings/tips',edit=grid+'/'+f.tip+'/edit';
  for(const width of [320,390]){
   const page=await author.newPage(),errors=[];await page.setViewportSize({width,height:844});await page.emulateMedia({reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(String(e)));
   try{
    await page.goto(base+grid);await ready(page);const sc=page.locator('main .admin-grid-scroller'),link=sc.locator('a[href="'+edit+'"]');await link.waitFor();
    await page.waitForFunction(edit=>{const a=[...document.querySelectorAll('main .admin-grid-scroller a')].find(x=>x.getAttribute('href')===edit);return !!a?.closest('tr')&&!a.closest('tr').textContent.includes('実効公開状態未取得')},edit);
    const initial=await sc.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,pageWidth:document.documentElement.clientWidth,pageScroll:document.documentElement.scrollWidth}));
    for(let i=0;i<100;i++){await page.keyboard.press('Tab');if(await sc.evaluate(el=>el.contains(document.activeElement)))break;}
    const focus=await sc.evaluate(el=>({self:document.activeElement===el,visible:el.matches(':focus-visible'),outline:getComputedStyle(el).outlineStyle,label:el.getAttribute('aria-label'),role:el.getAttribute('role')}));
    let right=false,left=false;
    if(focus.self&&initial.scroll>initial.width){await page.keyboard.press('ArrowRight');right=await page.waitForFunction(()=>document.querySelector('main .admin-grid-scroller').scrollLeft>0,{},{timeout:2000}).then(()=>true,()=>false);await page.keyboard.press('ArrowLeft');left=await page.waitForFunction(()=>document.querySelector('main .admin-grid-scroller').scrollLeft<=1,{},{timeout:2000}).then(()=>true,()=>false);}
    let reached=false;for(let i=0;i<100;i++){if(await link.evaluate(el=>el===document.activeElement)){reached=true;break;}await page.keyboard.press('Tab');}
    const visible=reached&&await link.evaluate(el=>{const a=el.getBoundingClientRect(),r=el.closest('.admin-grid-scroller').getBoundingClientRect();return a.left>=Math.max(r.left,0)-1&&a.right<=Math.min(r.right,innerWidth)+1&&a.top>=0&&a.bottom<=innerHeight+1&&el.matches(':focus-visible');});
    if(visible){await page.keyboard.press('Enter');await page.waitForURL(u=>u.pathname===edit);await page.locator('main .studio-editor > form').waitFor();}
    const title=await page.locator('main h1').allTextContents();
    result['出力.表内横移動']&&=right&&left;result['出力.領域フォーカス']&&=focus.self&&focus.visible&&focus.outline!=='none';result['出力.領域名']&&=focus.role==='region'&&focus.label==='設定';result['出力.編集到達']&&=visible&&new URL(page.url()).pathname===edit;result['出力.ページ横はみ出しなし']&&=initial.pageScroll<=initial.pageWidth+1;
    console.log('GRID_SCROLL',JSON.stringify({width,initial,focus,right,left,visible,title}));assert.deepEqual(errors,[]);
   }finally{await page.close();}
  }
  return result;
 }finally{await browser.close();}
}
