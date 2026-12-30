/** Real Nuxt, API and disposable DB observation of LG-08.
 * Faults are confined to declared HTTP/router environment conditions;
 * the generated CAT tests, not this driver, own the allowed Outcome. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from './reader-contract-driver.mjs';
const project=m=>({pos:m.partOfSpeechId,definition:m.definition,origins:m.etymologies.map(o=>({language:o.languageId??'',word:o.wordId??'',note:o.note}))});
async function readMeanings(page){
  return page.locator('.word-meanings > section.word-meaning').evaluateAll(rows=>rows.map(row=>({
    pos:row.querySelector('select').value,definition:row.querySelector('textarea').value,
    origins:[...row.querySelectorAll('.word-origin')].map(o=>({language:o.querySelectorAll('select')[0].value,word:o.querySelector('input[role=combobox]').dataset.selectedId??'',note:o.querySelector('textarea').value}))
  })));
}
const failureReasons={missing:'同じスペルの既存単語を確認できません',ineligible:'同じスペルの既存単語を確認できません',invalid:'品詞・意味・語源の入力または参照が不正', 'nav-fail':'既存単語への移動に失敗しました','read-fail':'同じスペルの既存単語を確認できません',retry:'同じスペルの既存単語を確認できません',changed:'送信後に入力が変更されたか、意味以外の未保存変更があります','nonmeaning-changed':'送信後に入力が変更されたか、意味以外の未保存変更があります'};
export async function observeHandoff(entry,condition){
  const {base,f,browser,author,create,get,request,ready,publish}=await openFixture();
  const mark='cat-handoff-'+randomUUID().slice(0,8),[noun,verb,adj]=Array.from({length:3},()=>randomUUID());
  const meaning=(pos,definition,etymologies=[])=>({id:randomUUID(),partOfSpeechId:pos,definition,etymologies});
  const creating=entry==='create',empty=condition==='empty';
  let release=()=>{};
  try{
    const language=await create('language',f.seriesA,mark+'-language','',{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''},{id:verb,name:'動詞',description:''},{id:adj,name:'形容詞',description:''}])});
    const otherLanguage=condition==='ineligible'?await create('language',f.seriesA,mark+'-other-language'):null;
    const origin=await create('word',language,mark+'-origin','',{meanings:JSON.stringify([meaning(noun,'origin')])});
    const targetMeanings=condition==='many'?Array.from({length:30},(_,i)=>meaning(noun,'existing '+i)):[meaning(noun,'noun 1'),meaning(verb,'verb'),meaning(noun,'noun 2')];
    const target=await create('word',language,mark+'-X','',{meanings:JSON.stringify(targetMeanings)});
    const sourceMeanings=empty?[]:[meaning(verb,'original',[{id:randomUUID(),languageId:language,wordId:origin,note:'source origin'}]),meaning(noun,'second',[{id:randomUUID(),note:'free origin'}]),meaning(adj,'third')];
    const source=await create('word',language,mark+'-source','',{meanings:JSON.stringify(sourceMeanings)});
    // Collision against the retained published spelling X while draft is Y.
    await publish(language);
    await publish(target);
    const old=await get(target);
    await request('PATCH','/api/admin/nodes/'+target,{expectedRevision:old.revision,content:{...old.draft,title:mark+'-Y'}});
    const targetPath='/admin/series/'+f.seriesA+'/dictionaries/words/'+target+'/edit';
    const sourcePath=creating?'/admin/series/'+f.seriesA+'/create/word/'+language:'/admin/series/'+f.seriesA+'/dictionaries/words/'+source+'/edit';
    const saved=await request('GET','/api/admin/nodes');
    const before=saved.filter(n=>n.id===source||n.id===target);
    const page=await author.newPage();await page.goto(base+sourcePath);await ready(page);
    const input='unsaved '+mark;
    let latestInput=input,title,definition,pos,visibility,button,date;
    // The publication date belongs to the original word and is never a meaning.
    const changedDate='2099-02-03T09:15:12';
    if(creating){
      await page.locator('form.create-form').waitFor();
      title=page.getByRole('textbox',{name:'綴り',exact:true});
      definition=page.getByRole('textbox',{name:'新しい意味・説明'});
      pos=page.getByRole('combobox',{name:'新しい意味の品詞'});if(!empty)await pos.selectOption(noun);
      visibility=page.getByRole('checkbox',{name:'新規単語を公開設定で作成'});await visibility.uncheck();
      button=page.getByRole('button',{name:'作成',exact:true});
    }else{
      await page.getByRole('heading',{name:'単語：'+mark+'-source',exact:true}).waitFor();
      title=page.getByRole('textbox',{name:'綴り',exact:true});
      if(!empty){
        definition=page.locator('.word-meaning').first().getByRole('textbox',{name:'意味・説明'});
        await page.locator('.word-meaning').first().getByRole('textbox',{name:'語源の説明'}).fill('edited origin');
      }
      if(condition==='nonmeaning-changed'){
        date=page.locator('.publication-editor input[type="datetime-local"]');
        await date.fill(changedDate);
        assert.equal(await date.inputValue(),changedDate);
      }
      button=page.getByRole('button',{name:'下書きを保存'});
    }
    await title.fill(mark+'-X');if(!empty)await definition.fill(input);
    const expectedSource=sourceMeanings.map(project);
    if(!empty){expectedSource[0].definition=input;expectedSource[0].origins[0].note='edited origin';}
    // Same-POS insertion order is an independent LG-08 expectation, not the product algorithm.
    const expectedTarget=empty?targetMeanings.map(project):creating?[...targetMeanings.map(project),{pos:noun,definition:input,origins:[]}]:
      condition==='many'?[...targetMeanings.map(project),expectedSource[1],expectedSource[0],expectedSource[2]]:
      [project(targetMeanings[0]),project(targetMeanings[1]),expectedSource[0],project(targetMeanings[2]),expectedSource[1],expectedSource[2]];
    const writes=[];page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method()})});
    let reads=0,faults=0;
    await page.route(u=>u.pathname==='/api/admin/editor-context'&&u.searchParams.get('mode')==='edit'&&u.searchParams.get('id')===target,async route=>{
      ++reads;
      if(['missing','ineligible','invalid'].includes(condition)&&reads===1){
        const response=await route.fetch();assert.ok(response.ok());const rows=await response.json();
        assert.ok(rows.some(n=>n.id===target));faults++;
        const altered=condition==='missing'?rows.filter(n=>n.id!==target):rows.map(n=>n.id!==target?n:condition==='ineligible'?{...n,parentId:otherLanguage}:{...n,draft:{...n.draft,details:{...n.draft.details,meanings:'['}}});
        await route.fulfill({response,json:altered});return;
      }
      if(['read-fail','retry'].includes(condition)&&reads>=2){faults++;await route.fulfill({status:503,json:{message:'injected context read failure'}});return;}
      await route.continue();
    });
    if(condition==='nav-fail'){
      await page.evaluate(path=>{
        const router=document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router;
        window.catNavigationFaults=0;
        router.beforeEach(to=>{if(to.path===path){window.catNavigationFaults++;return false;}});
      },targetPath);
    }
    if(condition==='retry'){
      await page.evaluate(({sourcePath,targetPath})=>{
        const router=document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router;
        window.catBlockSourceReturn=true;window.catBlockedSourceReturnCount=0;
        router.beforeEach((to,from)=>{
          if(window.catBlockSourceReturn&&from.path===targetPath&&to.path===sourcePath){window.catBlockedSourceReturnCount++;return false;}
        });
      },{sourcePath,targetPath});
    }
    const mutationPath=creating?'/api/admin/nodes':'/api/admin/nodes/'+source,method=creating?'POST':'PATCH';
    let received;
    if(condition==='changed'){
      let receive;
      const held=new Promise(resolve=>{release=resolve;});
      received=new Promise(resolve=>{receive=resolve;});
      await page.route(u=>u.pathname===mutationPath,async route=>{
        if(route.request().method()!==method)return route.continue();
        try{const response=await route.fetch();receive({status:response.status(),problem:await response.json()});await held;await route.fulfill({response});}
        catch(error){receive({error:String(error)});await route.abort().catch(()=>{});}
      });
    }
    const response=page.waitForResponse(r=>r.request().method()===method&&new URL(r.url()).pathname===mutationPath);
    await button.click();
    if(received){
      const receipt=await Promise.race([received,new Promise(resolve=>{const timer=setTimeout(()=>resolve({error:'mutation did not reach server'}),10000);timer.unref();})]);
      assert.equal(receipt.error,undefined);assert.equal(receipt.status,409);assert.equal(receipt.problem.code,'duplicate-spelling');assert.equal(receipt.problem.existingWordId,target);
      latestInput='changed after submission '+mark;await definition.fill(latestInput);
      if(!creating)expectedSource[0].definition=latestInput;
      release();
    }
    const rejected=await response;assert.equal(rejected.status(),409);const problem=await rejected.json();
    assert.equal(problem.code,'duplicate-spelling');assert.equal(problem.existingWordId,target);
    const terminal=page.getByRole('alert').filter({hasText:/既存単語の編集に移りました|既存単語を確認できません|引継ぎできません|既存単語への移動に失敗しました|元の入力を保持しています/});
    let retryPresented;
    try {
      if(condition==='retry'){
        await page.waitForURL(u=>u.pathname===targetPath);
        const retry=page.getByRole('button',{name:'元の入力へ戻る・再取得',exact:true});
        await retry.waitFor({timeout:12000});await page.waitForFunction(()=>window.catBlockedSourceReturnCount===1);
        assert.ok(faults>0);retryPresented=await retry.isVisible()&&await retry.isEnabled();
        const firstFailure=await terminal.innerText();assert.ok(firstFailure.includes(failureReasons.retry)&&firstFailure.includes('元の入力を保持しています'));
        assert.equal(new URL(page.url()).pathname,targetPath);
        await page.evaluate(()=>{window.catBlockSourceReturn=false;});await retry.click();
      }
      if(['read-fail','retry'].includes(condition)){
        await page.waitForURL(u=>u.pathname===sourcePath,{timeout:12000});
        await page.waitForFunction(({titleText,create,path})=>{
          if(location.pathname!==path)return false;
          const root=document.querySelector(create?'form.create-form':'.studio-editor form');
          return [...(root?.querySelectorAll('input')??[])].some(x=>x.value===titleText)&&
            [...document.querySelectorAll('[role="alert"]')].some(e=>e.textContent.includes('元の入力を保持しています'));
        },{titleText:mark+'-X',create:creating,path:sourcePath},{timeout:12000});
      }
      await terminal.waitFor({timeout:15000});
    }catch(error){
      console.error('CAT_HANDOFF_WAIT_FAILED '+JSON.stringify({entry,condition,path:new URL(page.url()).pathname,reads,faults,alerts:await page.getByRole('alert').allTextContents()}));throw error;
    }
    const screen=new URL(page.url()).pathname===targetPath?'衝突先':new URL(page.url()).pathname===sourcePath?'元入力':'その他';
    const message=await terminal.innerText();
    let retained=false,exact=false;
    if(screen==='元入力'){
      if(creating)retained=(await title.inputValue())===mark+'-X'&&(await definition.inputValue())===(empty?'':latestInput)&&(empty||await pos.inputValue()===noun)&&!(await visibility.isChecked());
      else retained=(await title.inputValue())===mark+'-X'&&equal(await readMeanings(page),expectedSource)&&(!date||await date.inputValue()===changedDate);
    }
    if(screen==='衝突先')exact=(await page.getByRole('textbox',{name:'綴り',exact:true}).inputValue())===mark+'-Y'&&equal(await readMeanings(page),expectedTarget);
    if(['missing','ineligible','invalid'].includes(condition))assert.equal(faults,1);
    if(condition==='nav-fail')assert.equal(await page.evaluate(()=>window.catNavigationFaults),1);
    if(['read-fail','retry'].includes(condition)){assert.ok(faults>=1);assert.equal(faults,reads-1);}
    const after=await request('GET','/api/admin/nodes');
    const unchanged=equal(after.filter(n=>n.id===source||n.id===target),before)&&after.filter(n=>n.parentId===language&&n.kind==='word').length===3;
    const output={'出力.画面':screen,'出力.意味内容一致':exact,'出力.元入力保持':retained,
      '出力.成功表示':message.includes('既存単語の編集に移りました')&&message.includes(empty?'追加する意味はありません。':'未保存です。'),
      '出力.失敗表示':Boolean(failureReasons[condition]&&message.includes(failureReasons[condition])&&message.includes('元の入力を保持しています')),
      '出力.追加書込なし':equal(writes,[{path:mutationPath,method}])&&unchanged};
    if(condition==='retry')output['出力.復旧操作提示']=retryPresented;
    console.log('CAT_HANDOFF_OBSERVATION '+JSON.stringify({entry,condition,reads,faults,output}));
    await page.close();return output;
  }finally{release();await browser.close();}
}
export function createDriver(){
  async function observe(trigger,input){
    assert.equal(trigger,'同綴拒否');
    const entry={'新規':'create','改名':'rename'}[input['入力.経路']],condition={'成立':'success','空意味':'empty','対象欠落':'missing','対象不適格':'ineligible','多数の語義':'many','構造参照不正':'invalid','遷移拒否':'nav-fail','再取得失敗':'read-fail','復旧拒否後再試行':'retry','送信後変更':'changed','意味外変更':'nonmeaning-changed'}[input['入力.条件']];
    assert.ok(entry&&condition);return observeHandoff(entry,condition);
  }
  return {async prepare(){},async observeState(){return{};},outputOperationTransport:'js-driver-provide/v1',
    async triggerProvidedOperation(operation,trigger,input){assert.equal(operation,'handoff-result');return observe(trigger,input);}};
}
