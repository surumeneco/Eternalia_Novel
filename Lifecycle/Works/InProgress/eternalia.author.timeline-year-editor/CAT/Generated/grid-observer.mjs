/** Observe existing Confirmed timeline-year-editor cases through actual Nuxt,
 * NestJS and disposable PostgreSQL. No product changes or replacement oracle. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeGrid(condition){
 const {base,f,browser,author,create,get,publish,request,ready}=await openFixture();
 const mark='year-cat-'+randomUUID();
 const series=await create('series',null,mark+'-series'),root='/admin/series/'+series;
 await publish(series);
 const first=condition==='初回基準作成',baseEdit=condition==='基準区分編集',fixed=first||baseEdit;
 const make=['区分新規0','出来事新規負年','年数のみ未保存','初回基準作成'].includes(condition);
 const kind=['区分新規0','区分編集負年','不正範囲','区分相対年欠損','初回基準作成','基準区分編集'].includes(condition)?'periodization':'event';
 const values={'区分新規0':'0','出来事新規負年':'-5','区分編集負年':'-200','出来事編集0':'0','出来事未設定':'','区分相対年欠損':'','初回基準作成':'0','基準区分編集':'0','不正小数':'1.5','不正範囲':'9007199254740992','年数のみ未保存':'-8'};
 const previews={'区分新規0':'0','出来事新規負年':'95','区分編集負年':'-200','出来事編集0':'100','出来事未設定':'未設定・換算不能','区分相対年欠損':'未設定・換算不能','初回基準作成':'0','基準区分編集':'0','不正小数':'未設定・換算不能','不正範囲':'未設定・換算不能','年数のみ未保存':'92'};
 const value=values[condition],invalid=['不正小数','不正範囲','区分相対年欠損'].includes(condition),cancel=condition==='年数のみ未保存';
 assert.ok(Object.hasOwn(values,condition));
 try{
  const baseId=first?null:await create('periodization',series,mark+'-base','old',{relativeYears:'0'});
  if(baseId)await publish(baseId);
  const period=fixed?baseId:await create('periodization',series,mark+'-period','old',{relativeYears:'100'});
  const event=fixed?null:await create('event',period,mark+'-event','old',{year:'10'});
  if(!fixed){await publish(period);await publish(event);}
  const parent=kind==='periodization'?series:period,id=kind==='periodization'?period:event;
  const path=make?root+'/create/'+kind+'/'+parent:root+'/timeline/'+(kind==='periodization'?'periods':'events')+'/'+id+'/edit';
  const snapshot=async()=> (await request('GET','/api/admin/nodes')).sort((a,b)=>a.id.localeCompare(b.id));
  const before=await snapshot(),initial=before.find(n=>n.id===id);
  const page=await author.newPage();await page.setViewportSize({width:390,height:844});
  const writes=[];page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method(),body:r.postDataJSON()})});
  await page.goto(base+path);await ready(page);
  const form=page.locator(make?'form.create-form':'.studio-editor > form').first();
  const title=form.getByRole('textbox',{name:kind==='periodization'?'年代区分名':'出来事名',exact:true}),body=form.getByRole('textbox',{name:'概要',exact:true});
  await title.waitFor();await body.waitFor();
  const year=form.locator('.timeline-year-editor input'),preview=form.locator('.timeline-year-editor output');
  await year.waitFor();const newTitle=mark+'-updated';
  if(!cancel){await title.fill(newTitle);await body.fill('description')}
  if(!fixed)await year.fill(value);
  const shown=await preview.innerText();
  const viewText=await form.locator('.timeline-year-editor').innerText();
  const view=shown===previews[condition]&&((await year.getAttribute('aria-invalid'))==='true')===(invalid&&condition!=='区分相対年欠損')&&(kind!=='event'||viewText.includes(mark+'-period'))&&viewText.includes(fixed?newTitle:mark+'-base')&&!viewText.includes('共通年')&&await year.evaluate(el=>el.readOnly)===fixed&&(!fixed||await year.inputValue()==='0');
  let writeOk=false,protectedInput=false;
  if(cancel){
   await form.getByRole('button',{name:'キャンセル',exact:true}).click();
   const dialog=page.locator('dialog.eternalia-dialog[open]');await dialog.waitFor();
   // Preserve only-year dirty state, declining the actual discard dialog.
   await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();
   await dialog.waitFor({state:'hidden'});
   protectedInput=await year.inputValue()===value&&await title.inputValue()===''&&await body.inputValue()===''&&new URL(page.url()).pathname===path;
   writeOk=writes.length===0&&equal(await snapshot(),before);
  }else if(invalid){
   await form.getByRole('button',{name:'下書きを保存',exact:true}).click();
   await form.locator('.timeline-year-editor [role="alert"]').waitFor();
   protectedInput=await year.inputValue()===value&&await title.inputValue()===newTitle&&await body.inputValue()==='description';
   writeOk=writes.length===0&&equal(await snapshot(),before)&&(await year.getAttribute('aria-invalid'))==='true';
  }else{
   const endpoint=make?'/api/admin/nodes':'/api/admin/nodes/'+id,method=make?'POST':'PATCH';
   const response=page.waitForResponse(r=>r.request().method()===method&&new URL(r.url()).pathname===endpoint);
   await form.getByRole('button',{name:make?'作成':'下書きを保存',exact:true}).click();
   const saved=await response;assert.ok(saved.ok(),await saved.text());
   const newId=make?(await saved.json()).id:id;
   await page.getByRole('heading',{name:(kind==='periodization'?'年代区分':'出来事')+'：'+newTitle,exact:true}).waitFor();
   if(!make)await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
   const stored=await get(newId),key=kind==='periodization'?'relativeYears':'year';
   writeOk=writes.length===1&&writes[0].method===method&&writes[0].path===endpoint&&writes[0].body.content.title===newTitle&&writes[0].body.content.body==='description'&&(writes[0].body.content.details[key]??'')===value&&(make?writes[0].body.kind===kind&&writes[0].body.parentId===parent:writes[0].body.expectedRevision===initial.revision)&&stored.parentId===parent&&stored.draft.title===newTitle&&stored.draft.body==='description'&&(stored.draft.details[key]??'')===value&&(make?stored.published===null:equal(stored.published,initial.published));
   if(fixed)writeOk&&=stored.draft.details.timelineBase==='true'&&stored.draft.details.relativeYears==='0'&&(first||newId===baseId);
   if(condition==='区分新規0')writeOk&&=stored.draft.details.timelineBase!=='true';
   const unchanged=await snapshot();writeOk&&=equal(unchanged.filter(n=>n.id!==newId),before.filter(n=>n.id!==newId));
   protectedInput=writeOk;
  }
  assert.ok(view, 'Unexpected timeline preview, validation or parent: ' + condition);
  assert.ok(writeOk, 'Unexpected request or stored revision: ' + condition);
  assert.ok(protectedInput, 'An edit was lost: ' + condition);
  const output = {
    '出力.換算表示':shown,
    '出力.保存':!writes.length ? 'なし' : writes[0].method === 'POST' ? '新規' : '更新',
  };
  console.log('TIMELINE_YEAR_CAT '+JSON.stringify({condition,shown,output,writeCount:writes.length}));return {output};
 }finally{await browser.close()}
}
