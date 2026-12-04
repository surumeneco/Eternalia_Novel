import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {chromium} from 'playwright';
const scenario = 'delete';
export function createDriver(){
  return {
    async prepare(){},
    async observeState(){return {};},
    async trigger(_trigger,input){
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
      assert.notEqual(process.env.NODE_ENV,'production');
      const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
      const base=process.env.HTTP_BASE_URL;
      assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
      const browser=await chromium.launch({headless:true});
      try {
        const context=await browser.newContext({locale:'ja-JP'});
        await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
        const page=await context.newPage();page.setDefaultTimeout(10000);
        const api='/api/admin/masters/classifications';
        async function request(method,data){const r=await context.request.fetch(base+api,{method,headers:{Origin:base},...(data===undefined?{}:{data})});assert.ok(r.ok(),`${method}: ${r.status()}`);return r.json();}
        const saved=await request('POST',{kind:'master-'+randomUUID(),name:input['入力.保存名']??'保存済名称',value:'値',order:0});
        await page.goto(base+'/admin/masters/classifications');
        await page.getByLabel('区分種別',{exact:true}).first().waitFor();
        let row;
        for(const candidate of await page.locator('.master-table tbody tr').all()){
          const kind=candidate.getByLabel('区分種別',{exact:true});if(await kind.count()&&await kind.inputValue()===saved.kind){row=candidate;break;}
        }
        assert.ok(row,'fixture row must exist');
        const name=row.getByLabel('名称',{exact:true});
        await page.getByRole('button',{name:'再読込',exact:true}).waitFor();
        await name.fill(input['入力.入力名']??input['入力.変更名']);
        const dialog=page.locator('dialog[open]');
        let observed;
        if(scenario==='leave'){
          await page.locator('header a[href="/admin"]').first().click();
          await Promise.race([dialog.waitFor({state:'visible'}),page.waitForURL(base+'/admin')]);
          const shown=await dialog.isVisible();
          if(shown){await dialog.locator('.dialog-actions button').first().click();await dialog.waitFor({state:'hidden'});}
          const editing=new URL(page.url()).pathname==='/admin/masters/classifications';
          observed={'出力.確認表示':shown,'出力.現在画面':editing?'編集':'移動先','出力.入力名':editing?await name.inputValue():''};
        }else{
          await row.getByRole('button',{name:'削除',exact:true}).click();
          await dialog.waitFor({state:'visible'});
          const message=await dialog.locator('#dialog-message').innerText();
          const text=await dialog.innerText();
          await dialog.locator('.dialog-actions button').first().click();await dialog.waitFor({state:'hidden'});
          observed={'出力.確認表示':true,'出力.確認対象名':message.match(/「([^」]+)」/)?.[1]??'','出力.区分文言':message.startsWith('区分「'),'出力.タグ文言':text.includes('タグ'),'出力.入力名':await name.inputValue()};
        }
        observed['出力.保存版不変']=isDeepStrictEqual((await request('GET')).find(x=>x.id===saved.id),saved);
        console.log('master-'+scenario,JSON.stringify(observed));
        return observed;
      }finally{await browser.close();}
    }
  };
}
