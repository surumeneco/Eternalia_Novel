/** Observes the confirmed LG-08 projection through actual Nuxt, API and disposable DB.
 * HTTP/route faults are injected only for the declared environment conditions.
 * The canonical generated tests own the allowed Outcome oracle. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from './reader-contract-driver.mjs';
const project=m=>({pos:m.partOfSpeechId,definition:m.definition,origins:m.etymologies.map(o=>({language:o.languageId??'',word:o.wordId??'',note:o.note}))});
async function readMeanings(page){
  return page.locator('.word-meanings > section.word-meaning').evaluateAll(rows=>rows.map(row=>({
    pos:row.querySelector('select').value,definition:row.querySelector('textarea').value,
    origins:[...row.querySelectorAll('.word-origin')].map(o=>({language:o.querySelectorAll('select')[0].value,word:o.querySelectorAll('select')[1].value,note:o.querySelector('textarea').value}))
  })));
}
export async function observeHandoff(entry,condition){
  const {base,f,browser,author,create,get,request,ready,publish}=await openFixture();
  const mark='cat-handoff-'+randomUUID().slice(0,8),[noun,verb,adj]=Array.from({length:3},()=>randomUUID());
  const meaning=(pos,definition,etymologies=[])=>({id:randomUUID(),partOfSpeechId:pos,definition,etymologies});
  try{
    const language=await create('language',f.seriesA,mark+'-language','',{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''},{id:verb,name:'動詞',description:''},{id:adj,name:'形容詞',description:''}])});
    const origin=await create('word',language,mark+'-origin','',{meanings:JSON.stringify([meaning(noun,'origin')])});
    const targetMeanings=condition==='limit'?Array.from({length:30},(_,i)=>meaning(noun,'existing '+i)):[meaning(noun,'noun 1'),meaning(verb,'verb'),meaning(noun,'noun 2')];
    const target=await create('word',language,mark+'-X','',{meanings:JSON.stringify(targetMeanings)});
    const sourceMeanings=[meaning(verb,'original',[{id:randomUUID(),languageId:language,wordId:origin,note:'source origin'}]),meaning(noun,'second',[{id:randomUUID(),note:'free origin'}]),meaning(adj,'third')];
    const source=await create('word',language,mark+'-source','',{meanings:JSON.stringify(sourceMeanings)});
    // Collision against the retained published spelling X while draft is Y.
    await publish(target);
    const old=await get(target);
    await request('PATCH','/api/admin/nodes/'+target,{expectedRevision:old.revision,content:{...old.draft,title:mark+'-Y'}});
    const targetPath='/admin/series/'+f.seriesA+'/dictionaries/words/'+target+'/edit';
    const sourcePath=entry==='create'?'/admin/series/'+f.seriesA+'/create/word/'+language:'/admin/series/'+f.seriesA+'/dictionaries/words/'+source+'/edit';
    const saved=await request('GET','/api/admin/nodes');
    const before=saved.filter(n=>n.id===source||n.id===target);
    const page=await author.newPage();await page.goto(base+sourcePath);await ready(page);
    const input='unsaved '+mark;
    let title,definition,pos,visibility,button;
    if(entry==='create'){
      await page.locator('form.create-form').waitFor();
      title=page.getByRole('textbox',{name:'タイトル',exact:true});
      definition=page.getByRole('textbox',{name:'新しい意味・説明'});
      pos=page.getByRole('combobox',{name:'新しい意味の品詞'});await pos.selectOption(noun);
      visibility=page.getByRole('checkbox',{name:'新規単語を公開設定で作成'});await visibility.uncheck();
      button=page.getByRole('button',{name:'作成',exact:true});
    }else{
      await page.getByRole('heading',{name:'単語：'+mark+'-source',exact:true}).waitFor();
      title=page.getByRole('textbox',{name:'名称・見出し',exact:true});
      definition=page.locator('.word-meaning').first().getByRole('textbox',{name:'意味・説明'});
      await page.locator('.word-meaning').first().getByRole('textbox',{name:'語源の説明'}).fill('edited origin');
      button=page.getByRole('button',{name:'下書きを保存'});
    }
    await title.fill(mark+'-X');await definition.fill(input);
    const expectedSource=sourceMeanings.map(project);expectedSource[0].definition=input;expectedSource[0].origins[0].note='edited origin';
    // The same-POS insertion order is a direct LG-08 expectation; do not call
    // the product's append algorithm to derive expected values.
    const expectedTarget=entry==='create'?[...targetMeanings.map(project),{pos:noun,definition:input,origins:[]}]:
      [project(targetMeanings[0]),project(targetMeanings[1]),expectedSource[0],project(targetMeanings[2]),expectedSource[1],expectedSource[2]];
    const writes=[];page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method()})});
    let reads=0,faults=0;
    await page.route(u=>u.pathname==='/api/admin/editor-context'&&u.searchParams.get('mode')==='edit'&&u.searchParams.get('id')===target,async route=>{
      ++reads;
      if(condition==='missing'&&reads===1){
        const response=await route.fetch();assert.ok(response.ok());const rows=await response.json();
        assert.ok(rows.some(n=>n.id===target));faults++;
        await route.fulfill({response,json:rows.filter(n=>n.id!==target)});return;
      }
      if(condition==='read-fail'&&reads>=2){faults++;await route.fulfill({status:503,json:{message:'injected context read failure'}});return;}
      await route.continue();
    });
    if(condition==='nav-fail'){
      await page.evaluate(path=>{
        const router=document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router;
        window.catNavigationFaults=0;
        router.beforeEach(to=>{if(to.path===path){window.catNavigationFaults++;return false;}});
      },targetPath);
    }
    const mutationPath=entry==='create'?'/api/admin/nodes':'/api/admin/nodes/'+source,method=entry==='create'?'POST':'PATCH';
    const response=page.waitForResponse(r=>r.request().method()===method&&new URL(r.url()).pathname===mutationPath);
    await button.click();const rejected=await response;assert.equal(rejected.status(),409);const problem=await rejected.json();
    assert.equal(problem.code,'duplicate-spelling');assert.equal(problem.existingWordId,target);
    // Wait for an actual terminal message, whether success or failure.
    const terminal=page.getByRole('alert').filter({hasText:/既存単語の編集に移りました|既存単語を確認できません|引継ぎできません|既存単語への移動に失敗しました|元の入力を保持しています/});
    // A read failure first shows the target's transient error, then remounts
    // the source form. Observe the completed source recovery, not that intermediate alert.
    // The CAT oracle still checks the restored values, the route and the actual write count.
    try {
      if(condition==='read-fail'){
        await page.waitForURL(u=>u.pathname===sourcePath,{timeout:12000});
        await page.waitForFunction(({titleText,create,path})=>{
          if(location.pathname!==path)return false;
          const root=document.querySelector(create?'form.create-form':'.studio-editor form');
          return [...(root?.querySelectorAll('input')??[])].some(x=>x.value===titleText)&&
            [...document.querySelectorAll('[role="alert"]')].some(e=>e.textContent.includes('元の入力を保持しています'));
        },{titleText:mark+'-X',create:entry==='create',path:sourcePath},{timeout:12000});
      }
      await terminal.waitFor({timeout:15000});
    }catch(error){
      console.error('CAT_HANDOFF_WAIT_FAILED '+JSON.stringify({entry,condition,path:new URL(page.url()).pathname,reads,faults,alerts:await page.getByRole('alert').allTextContents()}));
      throw error;
    }
    const screen=new URL(page.url()).pathname===targetPath?'衝突先':new URL(page.url()).pathname===sourcePath?'元入力':'その他';
    const message=await terminal.innerText();
    let retained=false,exact=false;
    if(screen==='元入力'){
      if(entry==='create')retained=(await title.inputValue())===mark+'-X'&&(await definition.inputValue())===input&&(await pos.inputValue())===noun&&!(await visibility.isChecked());
      else retained=(await title.inputValue())===mark+'-X'&&equal(await readMeanings(page),expectedSource);
    }
    if(screen==='衝突先'){
      exact=(await page.getByRole('textbox',{name:'名称・見出し',exact:true}).inputValue())===mark+'-Y'&&equal(await readMeanings(page),expectedTarget);
    }
    if(condition==='missing')assert.equal(faults,1);
    if(condition==='nav-fail')assert.equal(await page.evaluate(()=>window.catNavigationFaults),1);
    if(condition==='read-fail'){assert.ok(faults>=1);assert.equal(faults,reads-1);}
    const after=await request('GET','/api/admin/nodes');
    const unchanged=equal(after.filter(n=>n.id===source||n.id===target),before)&&after.filter(n=>n.parentId===language&&n.kind==='word').length===3;
    const output={'出力.画面':screen,'出力.意味内容一致':exact,'出力.元入力保持':retained,'出力.成功表示':message.includes('既存単語の編集に移りました')&&message.includes('未保存です。'),'出力.追加書込なし':equal(writes,[{path:mutationPath,method}])&&unchanged};
    console.log('CAT_HANDOFF_OBSERVATION '+JSON.stringify({entry,condition,reads,faults,output}));
    await page.close();return output;
  }finally{await browser.close();}
}
export function createDriver(){
  return {async prepare(){},async observeState(){return{};},async trigger(operation,input){
    assert.equal(operation,'同綴拒否');
    const entry={'新規':'create','改名':'rename'}[input['入力.経路']],condition={'成立':'success','対象欠落':'missing','上限超過':'limit','遷移拒否':'nav-fail','再取得失敗':'read-fail'}[input['入力.条件']];
    assert.ok(entry&&condition);return observeHandoff(entry,condition);
  }};
}
