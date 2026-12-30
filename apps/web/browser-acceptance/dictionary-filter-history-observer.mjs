import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openFixture} from '../tests/generated/reader-contract-driver.mjs';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function observeDictionaryFilterHistory(action){
 const {base,browser,anon,create,get,publish,request,ready}=await openFixture();
 const rows=[];
 try{
  const p='dictionary-history-'+randomUUID().slice(0,8),series=await create('series',null,p);
  const noun={id:randomUUID(),name:'名詞',description:'noun'},verb={id:randomUUID(),name:'動詞',description:'verb'};
  const classes={wordClasses:JSON.stringify([noun,verb]),characters:'[]'};
  const l=await create('language',series,p+'-language','',classes),other=await create('language',series,p+'-other','',classes);
  const senses=entries=>JSON.stringify(entries.map(([c,definition])=>({id:randomUUID(),partOfSpeechId:c.id,definition,etymologies:[]})));
  const a=await create('word',l,'alpha','',{meanings:senses([[noun,'sea blue'],[verb,'run'],[noun,'sky']])});
  const b=await create('word',l,'beta','',{meanings:senses([[verb,'sea motion'],[noun,'mountain']])});
  const hidden=await create('word',l,'hidden','',{meanings:senses([[noun,'sea hidden']])});
  const foreign=await create('word',other,'gamma','',{meanings:senses([[noun,'sea other']])});
  for(const id of [series,l,other,a,b,hidden,foreign])await publish(id);
  await request('POST','/api/admin/nodes/'+hidden+'/visibility',{expectedRevision:(await get(hidden)).revision,isPublic:false,publicSince:null});
  const path='/series/'+series+'/dictionaries/'+l,detail=path+'/words/'+a,otherPath='/series/'+series+'/dictionaries/'+other;
  for(const width of [320,1280]){
   const page=await anon.newPage();await page.setViewportSize({width,height:844});page.setDefaultTimeout(12000);
   const q=page.getByLabel('単語を検索',{exact:true}),pos=page.getByLabel('品詞'),list=page.locator('main .domain-list'),titles=()=>list.locator('.card-link-title').allTextContents();
   const link=()=>list.getByRole('link',{name:'alpha',exact:true});
   const clear=page.getByRole('button',{name:'条件を解除',exact:true});
   const expected=['alpha','beta'];
   const waitTitles=async values=>{try{await page.waitForFunction(v=>JSON.stringify([...document.querySelectorAll('main .domain-list .card-link-title')].map(x=>x.textContent))===JSON.stringify(v),values,{timeout:3500});return equal(await titles(),values);}catch{return false;}};
   const urlMatches=(query,part)=>{const u=new URL(page.url());return u.pathname===path&&(u.searchParams.get('q')??'')===query&&(u.searchParams.get('pos')??'')===part;};
   const waitUrl=async(query,part)=>{try{await page.waitForURL(u=>u.pathname===path&&(u.searchParams.get('q')??'')===query&&(u.searchParams.get('pos')??'')===part,{timeout:1500});return urlMatches(query,part);}catch{return false;}};
   const checkFilters=async()=>await q.inputValue()==='sea'&&await pos.inputValue()==='名詞'&&await waitTitles(['alpha']);
   await page.goto(base+path);await q.waitFor();await ready(page);
   const initial=await waitTitles(expected);
   await q.fill('sea');await waitTitles(expected);
   await pos.selectOption('名詞');const composite=await waitTitles(['alpha']);
   const summary=await link().locator('.card-link-summary').textContent();
   const summaryCorrect=summary==='[名詞] sea blue';
   await pos.selectOption('動詞');const sameSense=await waitTitles(['beta']);
   await q.fill('alpha');const spelling=await waitTitles(['alpha']);
   await q.fill('sea');await pos.selectOption('名詞');const settled=await waitTitles(['alpha']);
   const url=await waitUrl('sea','名詞');
   assert.ok(settled&&await link().count()===1,JSON.stringify({stage:'before detail',url:page.url(),query:await q.inputValue(),pos:await pos.inputValue(),titles:await titles()}));
   await link().click();await page.waitForURL(base+detail);
   const defs=page.locator('.meaning-list .meaning-definition');await defs.first().waitFor();
   const detailOrder=equal(await defs.allTextContents(),['sea blue','run','sky'])&&equal(await page.locator('.meaning-list .meaning-class').allTextContents(),['名詞','動詞','名詞']);
   await page.goBack();await page.waitForURL(u=>u.pathname===path);await q.waitFor();await ready(page);
   const snapshot = async () => {
     const names = await titles();
     const query = await q.inputValue(), part = await pos.inputValue();
     assert.ok(query === '' || query === 'sea');
     assert.ok(part === '' || part === '名詞');
     assert.ok(initial && composite && summaryCorrect && sameSense && spelling && detailOrder && url);
     const u = new URL(page.url());
     assert.equal(u.searchParams.get('q') ?? '', query);
     assert.equal(u.searchParams.get('pos') ?? '', part);
     return { '出力.検索語あり':!!query, '出力.品詞あり':!!part,
       '出力.一覧':equal(names,['alpha']) ? '該当語' : equal(names,expected) ? '全語' : equal(names,['gamma']) ? '別言語' : '不一致' };
   };
   const back=await checkFilters();
   if (action === '詳細から戻る') return await snapshot();
   await page.reload();await q.waitFor();await ready(page);const reload=await checkFilters();
   if (action === '再読込') return await snapshot();
   const directPath=path+'?'+new URLSearchParams({q:'sea',pos:'名詞'});
   await page.goto(base+directPath);await q.waitFor();await ready(page);const direct=await checkFilters();
   if (action === '条件付きURL') return await snapshot();
   const confidential=!(await page.locator('main').innerText()).includes('sea hidden')&&!(await titles()).includes('hidden')&&!(await titles()).includes('gamma')&&(await anon.request.get(base+'/api/public/items/'+hidden)).status()===404;
   await q.fill('sea');await pos.selectOption('名詞');await waitTitles(['alpha']);
   await clear.click();const cleared=await q.inputValue()===''&&await pos.inputValue()===''&&await waitTitles(expected);const urlCleared=await waitUrl('','');
   if (action === '条件解除') return await snapshot();
   await page.goto(base+otherPath);await q.waitFor();await ready(page);const isolated=await q.inputValue()===''&&await pos.inputValue()===''&&await waitTitles(['gamma']);
   if (action === '別言語へ移動') return await snapshot();
   rows.push({width,initial,composite,summaryCorrect,sameSense,spelling,url,detailOrder,back,reload,direct,confidential,cleared,urlCleared,isolated});
   await page.close();
  }
  const result={'出力.条件URL保持':rows.every(r=>r.url&&r.urlCleared),'出力.戻る条件復帰':rows.every(r=>r.back),'出力.直接再読込復帰':rows.every(r=>r.reload&&r.direct),'出力.意味検索維持':rows.every(r=>r.initial&&r.composite&&r.summaryCorrect&&r.sameSense&&r.spelling),'出力.詳細意味順維持':rows.every(r=>r.detailOrder),'出力.公開所属維持':rows.every(r=>r.confidential&&r.isolated),'出力.解除維持':rows.every(r=>r.cleared)};
  console.log('dictionary filter history evidence '+JSON.stringify(rows));console.log('dictionary filter history observed '+JSON.stringify(result));return result;
 }finally{await browser.close();}
}
