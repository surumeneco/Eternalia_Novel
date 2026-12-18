/** Existing setting-section-editor TCEs, through the real category/setting/section forms. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeSections(condition){
 const {base,browser,author,create,get,request,ready}=await openFixture(),mark='sections-'+randomUUID();
 const presets=[{title:'Origin',body:'Origin template'},{title:'History',body:'History template'}],ordered=[{title:'Title B',body:'Body B'},{title:'Title A',body:'Body A'}];
 try{
  const series=await create('series',null,mark+'-World'),category=await create('category',series,mark+'-People','',{presets:JSON.stringify(presets)}),tip=await create('tip',category,mark+'-Hero');
  const copiedAtSeed=(await request('GET','/api/admin/nodes')).filter(n=>n.parentId===tip&&n.kind==='tipSection').sort((a,b)=>a.order-b.order);
  assert.deepEqual(copiedAtSeed.map(n=>({title:n.draft.title,body:n.draft.body})),presets);
  const sectionA=await create('tipSection',tip,mark+'-Own origin','Independent origin'),sectionB=await create('tipSection',tip,mark+'-Own history','Independent history');
  const foreignTip=await create('tip',category,mark+'-Other hero');await create('tipSection',foreignTip,mark+'-Foreign item');
  const root='/admin/series/'+series,edit=(kind,id)=>root+'/settings/'+({category:'categories',tip:'tips',tipSection:'sections'}[kind])+'/'+id+'/edit',make=(kind,id)=>root+'/create/'+kind+'/'+id;
  const snapshot=async()=> (await request('GET','/api/admin/nodes')).sort((a,b)=>a.id.localeCompare(b.id));
  const initial=await snapshot(),page=await author.newPage(),writes=[],errors=[];
  await page.setViewportSize({width:390,height:844});page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method(),body:r.postDataJSON()})});
  const mount=async(kind,parent,id)=>{const path=id?edit(kind,id):make(kind,parent);await page.goto(base+path);await ready(page);const form=page.locator(id?'.admin-editor-page .studio-editor > form':'form.create-form');await form.waitFor();return {form,path}};
  const cancel=async(form,path)=>{await form.getByRole('button',{name:'キャンセル',exact:true}).click();const d=page.locator('dialog.eternalia-dialog[open]');await d.waitFor();await d.getByRole('button',{name:'キャンセル',exact:true}).click();await d.waitFor({state:'hidden'});return new URL(page.url()).pathname===path&&await form.count()===1};
  let display=true,input=true,write=true,nav=true;
  const result=()=>{const output={'出力.表示適合':display,'出力.入力保持':input,'出力.書込み適合':write,'出力.導線適合':nav};assert.deepEqual(errors,[]);console.log('SECTION_EDITOR '+JSON.stringify({condition,output,writes}));return {output}};
  const submit=async(form,kind,parent,title,body)=>{
   const before=await snapshot(),count=writes.length,reply=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/admin/nodes');
   await form.getByRole('button',{name:'作成',exact:true}).click();const r=await reply;assert.equal(r.status(),201,await r.text());const id=(await r.json()).id;
   await page.waitForURL(u=>u.pathname===edit(kind,id));await page.getByRole('heading',{name:({category:'カテゴリ',tip:'設定',tipSection:'設定項目'}[kind])+'：'+title,exact:true}).waitFor();
   const n=await get(id),w=writes.at(-1),after=await snapshot();
   const copied=after.filter(x=>x.parentId===id&&x.kind==='tipSection').sort((a,b)=>a.order-b.order);
   const expectedCopied=kind==='tip'?presets:[];
   const unchanged=equal(after.filter(x=>x.id!==id&&!copied.some(c=>c.id===x.id)),before);
   write&&=writes.length===count+1&&w.method==='POST'&&w.path==='/api/admin/nodes'&&w.body.kind===kind&&w.body.parentId===parent&&w.body.isPublic!==true&&n.parentId===parent&&n.draft.title===title&&n.draft.body===body&&n.published===null&&unchanged&&equal(copied.map(c=>({title:c.draft.title,body:c.draft.body})),expectedCopied)&&copied.every(c=>c.published===null);
   console.log('SECTION_SUBMIT '+JSON.stringify({kind,unchanged,copied:copied.map(c=>c.draft.title),write}));
   return n;
  };
  let {form,path}=await mount('category',series),editor=form.locator('.presets-editor');await editor.waitFor();
  for(const [t,b] of [['Title A','Body A'],['Title B','Body B']]){
   await editor.getByRole('button',{name:'項目を追加',exact:true}).click();await editor.locator('input').last().fill(t);await editor.locator('textarea').last().fill(b);
  }
  await editor.locator('.preset-item').nth(1).getByRole('button',{name:'Title Bを上へ移動',exact:true}).click();
  display&&=equal(await editor.locator('input').evaluateAll(xs=>xs.map(x=>x.value)),['Title B','Title A']);
  nav&&=await cancel(form,path);input&&=equal(await editor.locator('textarea').evaluateAll(xs=>xs.map(x=>x.value)),['Body B','Body A']);write&&=writes.length===0&&equal(await snapshot(),initial);
  if(condition==='未保存離脱取消'){
   ({form,path}=await mount('tipSection',tip));const body=form.locator('textarea[data-field="body"]');await body.fill('only body');nav&&=await cancel(form,path);input&&=await body.inputValue()==='only body';
   ({form,path}=await mount('tipSection',null,sectionA));const parent=page.locator('.tip-section-parent a');display&&=await parent.count()===1&&await parent.getAttribute('href')===edit('tip',tip);
   const independent=form.locator('textarea[data-field="body"]');await independent.fill('changed independent text');await parent.click();
   const d=page.locator('dialog.eternalia-dialog[open]');await d.waitFor();await d.getByRole('button',{name:'キャンセル',exact:true}).click();await d.waitFor({state:'hidden'});
   nav&&=new URL(page.url()).pathname===path;input&&=await independent.inputValue()==='changed independent text';write&&=writes.length===0&&equal(await snapshot(),initial);return result();
  }
  assert.equal(condition,'設定作成編集一連操作');
  await form.locator(':scope > label input[data-field="title"]').fill(mark+'-New category');const newCat=await submit(form,'category',series,mark+'-New category','');
  write&&=equal(JSON.parse(newCat.draft.details.presets),ordered);
  ({form,path}=await mount('tip',category));const preview=form.locator('.tip-preset-preview');await preview.waitFor();
  display&&=await form.locator('.tip-create-parent').innerText()==='カテゴリ：'+mark+'-People'&&equal(await preview.locator('li strong').allTextContents(),presets.map(p=>p.title))&&equal(await preview.locator('li p').allTextContents(),presets.map(p=>p.body));
  await form.locator(':scope > label input[data-field="title"]').fill(mark+'-New setting');await form.locator('textarea[data-field="body"]').fill('summary');input&&=await form.locator('textarea[data-field="body"]').inputValue()==='summary';const newTip=await submit(form,'tip',category,mark+'-New setting','summary');write&&=!Object.hasOwn(newTip.draft.details,'presets');
  ({form,path}=await mount('tip',null,tip));const list=form.locator('.tip-section-list');await list.waitFor();
  display&&=equal(await list.locator('li a').allTextContents(),[...presets.map(p=>p.title),mark+'-Own origin',mark+'-Own history']);nav&&=equal(await list.locator('li a').evaluateAll(xs=>xs.map(x=>x.getAttribute('href'))),[...copiedAtSeed.map(c=>edit('tipSection',c.id)),edit('tipSection',sectionA),edit('tipSection',sectionB)])&&await list.getByRole('link',{name:'設定項目を追加',exact:true}).getAttribute('href')===make('tipSection',tip);
  ({form,path}=await mount('tipSection',tip));display&&=await form.locator('.tip-create-parent').innerText()==='設定：'+mark+'-Hero';await form.locator(':scope > label input[data-field="title"]').fill(mark+'-Added section');await form.locator('textarea[data-field="body"]').fill('Independent body');input&&=await form.locator('textarea[data-field="body"]').inputValue()==='Independent body';const newSection=await submit(form,'tipSection',tip,mark+'-Added section','Independent body');
  ({form,path}=await mount('tipSection',null,sectionA));nav&&=await page.locator('.tip-section-parent a').getAttribute('href')===edit('tip',tip);input&&=await form.locator('textarea[data-field="body"]').inputValue()==='Independent origin';
  write&&=writes.length===3&&equal((await snapshot()).filter(n=>![newCat.id,newTip.id,newSection.id].includes(n.id)&&n.parentId!==newTip.id),initial);return result();
 }finally{await browser.close()}
}
