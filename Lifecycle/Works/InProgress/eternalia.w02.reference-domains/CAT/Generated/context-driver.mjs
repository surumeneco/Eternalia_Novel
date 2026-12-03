import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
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
  async trigger(name){try{
   assert.equal(name,'文脈表示');const root='/admin/series/'+f.seriesA;
   const headers={Origin:base};
   const req=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers,data});assert.ok(r.ok(),method+' '+path+': '+await r.text());return r.json()};
   const nodes=()=>req('GET','/api/admin/nodes');
   const get=async id=>{const node=(await nodes()).find(n=>n.id===id);assert.ok(node);return node};
   const action=async(id,endpoint,body={})=>req('POST','/api/admin/nodes/'+id+'/'+endpoint,{expectedRevision:(await get(id)).revision,...body});
   const create=async(kind,parentId,title,details={},body='')=>(await req('POST','/api/admin/nodes',{kind,parentId,content:{title,body,details}})).id;
   const row=(id,p=page)=>p.locator('.publication-row').filter({has:p.locator('input[type=checkbox][value="'+id+'"]')});
   const check=id=>row(id).locator('input[type=checkbox]');
   const open=async(path,p=page)=>{const r=await p.goto(base+path);assert.equal(r?.status(),200)};
   const result=values=>{console.log('Actual observed output',JSON.stringify(values));return Object.fromEntries(Object.entries(values).map(([k,v])=>['出力.'+k,v]))};
   const pos=randomUUID();const lang=await create('language',f.seriesA,'ref-language',{wordClasses:JSON.stringify([{id:pos,name:'参照名詞',description:''}])});const refWord=await create('word',lang,'ref-word',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:pos,definition:'固有語義',etymologies:[]}])});
   const period=await create('periodization',f.seriesA,'ref-era',{relativeYears:'100'});const event=await create('event',period,'ref-event',{year:'-12'},'固有出来事');const foreignPeriod=await create('periodization',f.seriesB,'foreign-era',{relativeYears:'100'});await create('event',foreignPeriod,'foreign-ref-event',{year:'-12'},'固有出来事');
   let all=true,yearSearch=true,yearView=true,wordSearch=true,owner=true,keep=true,foreign=true;
   for(const [path,id] of [['stories/chapters',f.chapter],['settings/tips',f.tip],['dictionaries/words',f.word],['timeline/events',f.event]]){
    await open(root+'/'+path+'/'+id+'/edit');await page.locator('.studio-editor form input[required]').first().waitFor();const ref=page.locator('.author-reference');if(await ref.count()!==1){all=false;continue;}
    const input=page.locator('.studio-editor form input[required]').first();const before=await input.inputValue();await input.fill(before+'-local');const query=ref.getByLabel('検索語');const kind=ref.getByLabel('種類');await query.fill('固有出来事');if(await kind.locator('option[value="event"]').count()){await kind.selectOption('event');const entry=ref.getByRole('button',{name:/ref-event/});yearSearch=yearSearch&&await entry.count()===1;foreign=foreign&&!(await ref.innerText()).includes('foreign-ref-event');if(await entry.count()===1){await entry.click();const t=await ref.locator('.reference-detail').innerText();yearView=yearView&&t.includes('ref-era')&&t.includes('-12')&&t.includes('88')&&t.includes('固有出来事');}else yearView=false;}else{yearSearch=false;yearView=false;}
    await kind.selectOption('word');await query.fill('固有語義');const w=ref.getByRole('button',{name:/ref-word/});wordSearch=wordSearch&&await w.count()===1;if(await w.count()===1){await w.click();const t=await ref.locator('.reference-detail').innerText();owner=owner&&t.includes('ref-language')&&t.includes('参照名詞')&&t.includes('固有語義')}else owner=false;const toggle=ref.locator('summary');if(await toggle.count()===1){await toggle.click();await toggle.click();}keep=keep&&await input.inputValue()===before+'-local';await input.fill(before);
   }
   return result({'四編集面':all,'年表検索':yearSearch,'年表示':yearView,'語義品詞検索':wordSearch,'所属表示':owner,'入力保持':keep,'他系列除外':foreign});
  }finally{await browser.close()}}
 };
}
