/** Actual browser observation for the existing reference-domains Confirmed PI.
 * This is a binding/observer, not the generated test oracle. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openFixture} from './reader-contract-driver.mjs';
export async function observeReferenceDomains(){
 const {base,f,browser,author,create,request,ready}=await openFixture();
 const mark='ref-cat-'+randomUUID(),pos=randomUUID(),foreignPos=randomUUID(),year='-123456789',common=String(Number(year)+100);
 const fields=['四編集面','年表検索','年表示','語義品詞検索','所属表示','入力保持','他系列除外'];
 const result=Object.fromEntries(fields.map(k=>['出力.'+k,true]));
 const merge=(k,v)=>{result['出力.'+k]&&=v};
 const observations=[];
 try{
  const cat=await create('category',f.seriesA,mark+'-category');
  const tip=await create('tip',cat,mark+'-setting','setting body '+mark);
  const language=await create('language',f.seriesA,mark+'-language','',{wordClasses:JSON.stringify([{id:pos,name:mark+'-noun',description:''}])});
  await create('word',language,mark+'-word','',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:pos,definition:'meaning '+mark,etymologies:[]}])});
  const editingWord=await create('word',language,mark+'-editing','',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:pos,definition:'draft',etymologies:[]}])});
  const period=await create('periodization',f.seriesA,mark+'-period','',{relativeYears:'100'});
  await create('event',period,mark+'-event','event body '+mark,{year});
  await create('periodization',f.seriesB,mark+'-foreign-base','',{relativeYears:'0'});
  const foreignPeriod=await create('periodization',f.seriesB,mark+'-foreign-period','',{relativeYears:'100'});
  await create('event',foreignPeriod,mark+'-foreign-event','event body '+mark,{year});
  const foreignLang=await create('language',f.seriesB,mark+'-foreign-language','',{wordClasses:JSON.stringify([{id:foreignPos,name:mark+'-noun',description:''}])});
  await create('word',foreignLang,mark+'-foreign-word','',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:foreignPos,definition:'meaning '+mark,etymologies:[]}])});
  const foreignCat=await create('category',f.seriesB,mark+'-foreign-category');
  await create('tip',foreignCat,mark+'-foreign-setting','setting body '+mark);
  const chapter=await create('chapter',f.part,mark+'-chapter',Array.from({length:40},(_,i)=>'saved '+i+' '+mark).join('\n'));
  const snapshot=async()=> (await request('GET','/api/admin/nodes')).sort((a,b)=>a.id.localeCompare(b.id));
  const before=await snapshot();
  for(const [screen,route,id] of [['chapter','stories/chapters',chapter],['tip','settings/tips',f.tip],['word','dictionaries/words',editingWord],['event','timeline/events',f.event]]){
   const page=await author.newPage();await page.setViewportSize({width:screen==='chapter'||screen==='word'?390:1280,height:844});page.setDefaultTimeout(15000);
   const writes=[];page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+u.pathname)});
   try{
    await page.goto(base+'/admin/series/'+f.seriesA+'/'+route+'/'+id+'/edit');await ready(page);
    const panel=page.locator('.author-reference');await panel.waitFor({state:'attached'});
    const trigger=panel.locator('.reference-trigger');
    const mobile=await trigger.isVisible();
    const title=page.locator('.studio-editor form input[data-field="title"]').first(),body=page.locator(screen==='word'?'.word-meaning textarea[data-field="description"]':'.studio-editor form textarea[rows="14"]').first();
    await body.waitFor();const originalTitle=await title.inputValue(),originalBody=await body.inputValue();
    const pending=originalBody+'\n'+Array.from({length:30},(_,i)=>'未保存 '+i+' '+mark).join('\n');
    // Chapter autosave may normally run; the composition guard is a separately
    // approved, observable input state. Do not simulate an OS IME.
    if(screen==='chapter'){await body.fill(pending);await body.dispatchEvent('compositionstart',{data:''});}
    else{await title.fill(originalTitle+' pending');await body.fill(pending);}
    await body.evaluate(el=>{el.setSelectionRange(3,9);el.scrollTop=100});
    const position=await body.evaluate(el=>({start:el.selectionStart,end:el.selectionEnd,scroll:el.scrollTop}));
    const checkBuffer=async()=>await body.inputValue()===pending&&await title.inputValue()===(screen==='chapter'?originalTitle:originalTitle+' pending')&&JSON.stringify(await body.evaluate(el=>({start:el.selectionStart,end:el.selectionEnd,scroll:el.scrollTop})))===JSON.stringify(position)&&writes.length===0;
    if(mobile)await trigger.click();
    await panel.locator('.reference-pane').waitFor();
    const select=panel.locator('select'),query=panel.locator('input[type=search]'),article=panel.locator('.reference-detail');
    const rows=[];
    const search=async(kind,q,name,foreignName)=>{
     if(await panel.locator('.reference-back').isVisible())await panel.locator('.reference-back').click();
     await select.selectOption(kind);await query.fill(q);
     const button=panel.locator('.reference-list button').filter({hasText:name});await button.waitFor();
     const scoped=await panel.locator('.reference-list button').filter({hasText:foreignName}).count()===0;
     if(await button.getAttribute('aria-pressed')!=='true')await button.click();
     await article.getByRole('heading',{name,exact:true}).waitFor();
     const text=await article.innerText(),retained=await checkBuffer();
     rows.push({kind,q,name,scoped,retained});
     merge('他系列除外',scoped);merge('入力保持',retained);return text;
    };
    merge('四編集面',await panel.count()===1);
    const setting=await search('tip','setting body '+mark,mark+'-setting',mark+'-foreign-setting');
    merge('所属表示',setting.includes(mark+'-category')&&setting.includes('setting body '+mark));
    const event=await search('event','event body '+mark,mark+'-event',mark+'-foreign-event');
    merge('年表検索',event.includes('event body '+mark));merge('年表示',event.includes(mark+'-period')&&JSON.stringify(await article.locator('.reference-sections dd').allTextContents())===JSON.stringify([year,common]));
    const yearResult=await search('event',year,mark+'-event',mark+'-foreign-event');
    merge('年表検索',yearResult.includes(mark+'-period'));
    const word=await search('word','meaning '+mark,mark+'-word',mark+'-foreign-word');
    merge('語義品詞検索',word.includes('meaning '+mark));merge('所属表示',word.includes(mark+'-language')&&word.includes(mark+'-noun'));
    const posResult=await search('word',mark+'-noun',mark+'-word',mark+'-foreign-word');
    merge('語義品詞検索',posResult.includes(mark+'-noun')&&posResult.includes('meaning '+mark));
    if(mobile){
      await panel.locator('.reference-close').click();
      merge('入力保持',await checkBuffer());
      await trigger.click();await article.waitFor();
    }else{
      await panel.locator('.reference-back').click();
      await query.waitFor();
    }
    merge('入力保持',await checkBuffer());
    observations.push({screen,rows,writes,position});
   }finally{await page.close()}
  }
  merge('入力保持',JSON.stringify(await snapshot())===JSON.stringify(before));
  console.log('REFERENCE_DOMAINS_CAT_OBSERVATIONS '+JSON.stringify({result,observations}));return result;
 }finally{await browser.close()}
}
export function createDriver(){return{async prepare(){},async observeState(){return{}},async trigger(operation){assert.equal(operation,'文脈表示');return observeReferenceDomains()}}}
