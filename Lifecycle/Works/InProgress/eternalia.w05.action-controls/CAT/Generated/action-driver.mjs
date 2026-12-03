import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
// This is an isolated stylesheet boundary test, not a substitute for Nuxt runtime acceptance.
// Read actual template class / icon selections for four existing author actions.
const master=await readFile('apps/web/app/components/AdminMasterCatalog.vue','utf8');
const buttonTags=[...master.matchAll(/<button\b([^>]*?)>([\s\S]*?)<\/button>/g)];
const roles=[['load','再読込'],['save(row)','保存'],['remove(row)','削除'],['create','追加']];
const buttons=roles.map(([event,label],index)=>{
  const match=buttonTags.find(m=>m[1].includes('@click="'+event+'"'));
  assert.ok(match,'missing source button '+event);
  const cls=match[1].match(/\bclass="([^"]+)"/)?.[1];assert.ok(cls);
  const icon=match[2].match(/<i\b[^>]*class="([^"]+)"[^>]*aria-hidden="true"[^>]*\/?\s*>/);
  return `<button id="b${index}" type="button" class="${cls}">${icon?`<i class="${icon[1]}" aria-hidden="true"></i> `:''}${label}</button>`;
});
export function createDriver(){
  let browser,page;
  return {
    async prepare(){
      browser=await chromium.launch({headless:true,...(process.env.CAT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CAT_CHROMIUM_EXECUTABLE_PATH}:{})});
      try {page=await browser.newPage({viewport:{width:1280,height:720}});await page.setContent('<div style="display:flex;align-items:start;gap:8px;padding:16px">'+buttons.join('')+'</div>');await page.addStyleTag({content:await readFile('apps/web/app/assets/css/eternalia.css','utf8')});}catch(e){await browser.close();throw e;}
    },
    async observeState(){return {};},
    async trigger(name){
      try {
        assert.equal(name,'操作群表示確認');
        const snapshot=()=>page.locator('button').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect(),c=getComputedStyle(el);return {x:r.x,y:r.y,w:r.width,h:r.height,padding:c.padding,border:c.borderWidth,radius:c.borderRadius,bg:c.backgroundColor,weight:c.fontWeight,icon:!!el.querySelector('.bi.bi-trash[aria-hidden="true"]'),name:el.textContent.trim()}}));
        const base=await snapshot();
        const common=base.every(x=>x.w>=44&&x.h>=44&&Math.abs(x.h-base[0].h)<1&&x.padding===base[0].padding&&x.border===base[0].border&&x.radius===base[0].radius);
        const hierarchy=base[1].bg!==base[0].bg&&Number(base[1].weight)>Number(base[0].weight)&&base[1].bg===base[3].bg&&base[2].icon&&base[2].name==='削除';
        const stable=async()=>{const rows=await snapshot();return rows.every((x,i)=>['x','y','w','h'].every(k=>Math.abs(x[k]-base[i][k])<1));};
        let unchanged=true;
        for(let i=0;i<4;i++){const btn=page.locator('#b'+i);await btn.hover();unchanged=unchanged&&await stable();await btn.focus();unchanged=unchanged&&await stable();await btn.evaluate(el=>el.disabled=true);unchanged=unchanged&&await stable();await btn.evaluate(el=>el.disabled=false);}
        const output={'出力.共通寸法':common,'出力.操作階層':hierarchy,'出力.状態寸法不変':unchanged};
        console.log('A-DS03/04 actual stylesheet action controls:',JSON.stringify({base,output,browser:browser.version()}));return output;
      }finally{await browser.close();}
    }
  };
}
