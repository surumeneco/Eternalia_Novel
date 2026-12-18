import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';

async function withAuthor(fn) {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const base=process.env.HTTP_BASE_URL;
  assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext({locale:'ja-JP'});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await context.newPage();
    page.setDefaultTimeout(10000);
    async function request(method,path,data) {
      const r=await context.request.fetch(base+path,{method,headers:{Origin:base},...(data===undefined?{}:{data})});
      assert.ok(r.ok(),`${method} ${path}: ${r.status()}`);
      return r.json();
    }
    async function clickAndReload(button,path,method,readPath) {
      const response=page.waitForResponse(r=>new URL(r.url()).pathname===path&&r.request().method()===method);
      const reload=page.waitForResponse(r=>r.request().method()==='GET'&&new URL(r.url()).pathname===(readPath??path.split('/').slice(0,5).join('/')));
      await button.click();
      assert.ok((await response).ok(),'write failed');
      assert.ok((await reload).ok(),'readback failed');
      await page.locator('button:not([disabled])').filter({hasText:'再読込'}).waitFor();
    }
    return await fn({fixture,base,page,request,clickAndReload});
  } finally { await browser.close(); }
}
async function masterRow(page, group, label) {
  const list=page.locator('.master-table tbody tr');
  await page.getByLabel(label,{exact:true}).first().waitFor();
  for(const row of await list.all()) {
    const input=row.getByLabel(label,{exact:true});
    if(await input.count()&&await input.inputValue()===group)return row;
  }
  throw Error('Missing master row: '+group);
}
export async function observeMaster() {
  return withAuthor(async ({fixture,base,page,request,clickAndReload})=>{
    const observed={};let persisted=true;
    for(const type of ['tags','classifications']) {
      const root=type==='tags'?'/admin/series/'+fixture.seriesA+'/masters/':'/admin/masters/';
      const path='/api'+root+type, key=type==='tags'?'group':'kind', label=type==='tags'?'タググループ':'区分種別';
      const unique='row-'+randomUUID();
      const a=await request('POST',path,{[key]:unique+'-A',name:'元A',value:'値A',order:0});
      const b=await request('POST',path,{[key]:unique+'-B',name:'元B',value:'値B',order:1});
      await page.goto(base+root+type);
      await page.getByRole('button',{name:'再読込',exact:true}).waitFor();
      const rowA=await masterRow(page,a[key],label),rowB=await masterRow(page,b[key],label);
      await rowA.getByLabel('名称',{exact:true}).fill('保存A');
      await rowB.getByLabel('名称',{exact:true}).fill('未保存B');
      await rowB.getByLabel('表示順',{exact:true}).fill('7');
      if(type==='classifications')await rowB.getByLabel('値',{exact:true}).fill('未保存値B');
      await clickAndReload(rowA.getByRole('button',{name:'保存',exact:true}),path+'/'+a.id,'PATCH',path);
      const nextB=await masterRow(page,b[key],label);
      const kept=await nextB.getByLabel('名称',{exact:true}).inputValue()==='未保存B'&&await nextB.getByLabel('表示順',{exact:true}).inputValue()==='7'&&(type==='tags'||await nextB.getByLabel('値',{exact:true}).inputValue()==='未保存値B');
      const rows=await request('GET',path);const latestA=rows.find(x=>x.id===a.id),latestB=rows.find(x=>x.id===b.id);
      const onlyA=latestA?.name==='保存A'&&latestA.revision===a.revision+1&&JSON.stringify(latestB)===JSON.stringify(b);
      persisted&&=onlyA;observed[type==='tags'?'出力.タグ別行入力保持':'出力.区分別行入力保持']=kept;
      console.log('master-row-buffer',type,'kept',kept,'onlyTargetPersisted',onlyA);
    }
    return {...observed,'出力.保存対象だけ反映':persisted};
  });
}
export async function observePublication(target) {
  return withAuthor(async ({fixture,base,page,request,clickAndReload})=>{
    const path='/api/admin/nodes',unique='row-'+randomUUID();
    const make=async suffix=>{
      const title=unique+suffix;
      const n=await request('POST',path,{kind:'chapter',parentId:fixture.part,content:{title,body:'公開稿',details:{},pages:['公開稿']}});
      await request('POST',path+'/'+n.id+'/publish',{expectedRevision:(await request('GET',path)).find(x=>x.id===n.id).revision});return {id:n.id,title};
    };
    const a=await make('-A'),b=await make('-B');
    const read=async id=>(await request('GET',path)).find(n=>n.id===id);
    const beforeA=await read(a.id),beforeB=await read(b.id);
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/publication');
    await page.getByLabel('領域').selectOption('stories');
    const row=x=>page.locator('.publication-row').filter({has:page.getByRole('heading',{name:x.title,exact:true})});
    const date=x=>row(x).locator('input[type="datetime-local"]');
    await date(b).waitFor();
    await date(a).fill('2031-02-03T09:15');await date(b).fill('2032-03-04T21:30');
    const subject = target === '後続' ? b : a;
    await clickAndReload(row(subject).getByRole('button',{name:'日時を保存',exact:true}),path+'/'+subject.id+'/visibility','POST','/api/admin/series/'+fixture.seriesA+'/publication');
    if (target) {
      const one = await read(a.id), two = await read(b.id);
      const changedA = one.revision === beforeA.revision+1, changedB = two.revision === beforeB.revision+1;
      assert.notEqual(changedA, changedB);
      assert.deepEqual(changedA ? two : one, changedA ? beforeB : beforeA);
      assert.equal((changedA ? one : two).publicSince, Date.parse(changedA ? '2031-02-03T00:15:00Z' : '2032-03-04T12:30:00Z'));
      const retained = [];
      if (!changedA && await date(a).inputValue() === '2031-02-03T09:15') retained.push('先頭');
      if (!changedB && await date(b).inputValue() === '2032-03-04T21:30') retained.push('後続');
      assert.equal(retained.length, 1);
      return { '出力.改訂行': changedA ? '先頭' : '後続', '出力.未保存日時の行': retained[0] };
    }
    const kept=await date(b).inputValue()==='2032-03-04T21:30';
    const afterA=await read(a.id),afterB=await read(b.id);
    const onlyA=afterA.publicSince===Date.parse('2031-02-03T00:15:00Z')&&afterA.revision===beforeA.revision+1&&JSON.stringify(afterB)===JSON.stringify(beforeB);
    console.log('publication-row-buffer','kept',kept,'onlyTargetPersisted',onlyA);
    return {'出力.別行日時保持':kept,'出力.保存対象だけ反映':onlyA};
  });
}
