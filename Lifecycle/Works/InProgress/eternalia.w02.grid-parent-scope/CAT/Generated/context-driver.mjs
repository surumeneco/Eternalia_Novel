import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
export function createDriver(){
 let browser,ctx,page,base,f;
 return {
  async prepare(){
   assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');assert.notEqual(process.env.NODE_ENV,'production');
   base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
   f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));assert.ok(f.seriesA&&f.authorToken);
   browser=await chromium.launch({headless:true});ctx=await browser.newContext({viewport:{width:1280,height:900}});
   await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);page=await ctx.newPage();
  },
  async observeState(){return {};},
  async trigger(name, input){try{
   assert.equal(name,'親を指定');
   const actionName = input['入力.操作'];
   const root='/admin/series/'+f.seriesA;
   const create=async(kind,parentId,title,details={})=>{
    const r=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title,body:'',details}}});
    assert.equal(r.status(),201,await r.text());return (await r.json()).id;
   };
   const table=page.locator('main .admin-node-grid');
   const editLink=(group,id)=>table.locator('a[href="'+root+'/'+group+'/'+id+'/edit"]');
   const add=page.locator('main .grid-create a[href*="/create/"]');
   const open=async(path,group,id)=>{
    const r=await page.goto(base+root+'/'+path);assert.equal(r?.status(),200);
    await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await editLink(group,id).waitFor();
   };
   const result=values=>{console.log('Actual observed output',JSON.stringify(values));return Object.fromEntries(Object.entries(values).map(([k,v])=>['出力.'+k,v]))};
   const volume2=await create('volume',f.seriesA,f.prefix+'-other-volume');
   const part2=await create('part',volume2,f.prefix+'-other-part');
   const chapter2=await create('chapter',part2,f.prefix+'-other-chapter');
   const language2=await create('language',f.seriesA,f.prefix+'-other-language');
   const word2=await create('word',language2,f.prefix+'-other-word',{meanings:'[]'});
   const foreignVolume=await create('volume',f.seriesB,f.prefix+'-foreign-volume');
   const foreignPart=await create('part',foreignVolume,f.prefix+'-foreign-part');
   const foreignChapter=await create('chapter',foreignPart,f.prefix+'-foreign-chapter');
   await open('stories/chapters','stories/chapters',f.chapter);
   await editLink('stories/chapters',chapter2).waitFor();

   const foreignExcluded=await table.locator('a[href$="/'+foreignChapter+'/edit"]').count()===0;
   assert.ok(foreignExcluded);
   async function snapshot(isWord = false) {
     const urls = await add.evaluateAll(links => links.map(a => a.getAttribute('href')));
     assert.ok(urls.length <= 1);
     const parent = !urls.length ? 'なし' :
       urls[0] === root+'/create/chapter/'+part2 ? '部' :
       urls[0] === root+'/create/word/'+language2 ? '言語' : '不一致';
     const group = isWord ? 'dictionaries/words' : 'stories/chapters';
     const old = await editLink(group,isWord ? f.word : f.chapter).count();
     const selected = await editLink(group,isWord ? word2 : chapter2).count();
     assert.equal(selected,1);
     assert.equal(await table.locator('a[href$="/'+foreignChapter+'/edit"]').count(),0);
     return result({'表示行':old ? '系列内' : isWord ? '選択言語' : '選択部', '追加先':parent});
   }
   if (actionName === '章一覧を開く') return await snapshot();
   const v=page.locator('[data-parent-filter="volume"]'),p=page.locator('[data-parent-filter="part"]');
   await v.selectOption(volume2);
   await editLink('stories/chapters',f.chapter).waitFor({state:'detached',timeout:10000});
   const top=await v.inputValue()===volume2&&await editLink('stories/chapters',chapter2).count()===1&&await editLink('stories/chapters',f.chapter).count()===0;
   assert.ok(top);
   if (actionName === '編を指定') return await snapshot();
   await p.selectOption(part2);
   await page.locator('main .grid-create a[href="'+root+'/create/chapter/'+part2+'"]').waitFor({timeout:10000});
   const direct=await p.inputValue()===part2&&await table.locator('tbody tr').count()===1&&await editLink('stories/chapters',chapter2).count()===1;
   const match=await add.count()===1&&await add.getAttribute('href')===root+'/create/chapter/'+part2;
   assert.ok(direct && match);
   if (actionName === '部を指定') return await snapshot();
   assert.equal(actionName, '言語を指定');
   await open('dictionaries/words','dictionaries/words',f.word);
   await editLink('dictionaries/words',word2).waitFor();
   const lang=page.locator('[data-parent-filter="language"]');
   await lang.selectOption(language2);
   await page.locator('main .grid-create a[href="'+root+'/create/word/'+language2+'"]').waitFor({timeout:10000});
   await editLink('dictionaries/words',f.word).waitFor({state:'detached',timeout:10000});
   const wordMatch=await lang.inputValue()===language2&&await add.count()===1&&await add.getAttribute('href')===root+'/create/word/'+language2&&await table.locator('tbody tr').count()===1&&await editLink('dictionaries/words',word2).count()===1&&await editLink('dictionaries/words',f.word).count()===0;
   assert.ok(wordMatch);
   return await snapshot(true);
  }finally{await browser.close()}}
 };
}
