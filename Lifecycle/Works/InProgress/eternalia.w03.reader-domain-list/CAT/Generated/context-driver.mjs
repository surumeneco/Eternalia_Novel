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
   const noun=randomUUID(),verb=randomUUID();const lang=await create('language',f.seriesA,f.prefix+'-senses',{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''},{id:verb,name:'動詞',description:''}])});
   const sense=(partOfSpeechId,definition)=>({id:randomUUID(),partOfSpeechId,definition,etymologies:[]});
   const w1=await create('word',lang,'alpha',{meanings:JSON.stringify([sense(noun,'海'),sense(verb,'走る')])},'not-the-meaning');
   const w2=await create('word',lang,'beta',{meanings:JSON.stringify([sense(noun,'走る')])});
   const w3=await create('word',lang,'gamma',{meanings:JSON.stringify([sense(verb,'走る')])});
   const emptyLang=await create('language',f.seriesA,'empty-language');const cat=await create('category',f.seriesA,'sort-category',{presets:'[]'});const a=await create('tip',cat,'Alpha',{},'first');const z=await create('tip',cat,'Zulu',{},'last');
   for(const id of [lang,w1,w2,w3,emptyLang,cat,a,z])await action(id,'publish');
   const reader=await browser.newContext();const p=await reader.newPage();await open('/series/'+f.seriesA+'/dictionaries/'+lang,p);const links=p.locator('.domain-list a.card-link');await links.first().waitFor();
   const desc=await p.locator('.domain-list').getByRole('link',{name:'alpha',exact:true}).innerText();const summary=desc.includes('名詞：海')&&desc.includes('動詞：走る')&&desc.indexOf('名詞：海')<desc.indexOf('動詞：走る')&&!desc.includes('not-the-meaning');
   const q=p.getByLabel('単語を検索'),pos=p.getByLabel('品詞');await q.fill('走る');await pos.selectOption('名詞');const match=await p.locator('.domain-list').getByRole('link',{name:'beta',exact:true}).count()===1&&await p.locator('.domain-list').getByRole('link',{name:'alpha',exact:true}).count()===0&&await p.locator('.domain-list').getByRole('link',{name:'gamma',exact:true}).count()===0;
   await q.fill('alpha');const spelling=await p.locator('.domain-list').getByRole('link',{name:'alpha',exact:true}).count()===1;await q.fill('not-existing');const noResults=await p.getByText('条件に一致する公開単語はありません。',{exact:true}).count()===1;const countZero=(await p.locator('[data-result-count]').count()===1)&&((await p.locator('[data-result-count]').innerText()).includes('0'));const clear=p.getByRole('button',{name:'条件を解除',exact:true});let reset=false;if(await clear.count()){await clear.click();reset=await q.inputValue()===''&&await pos.inputValue()===''&&await links.count()===3}
   await open('/series/'+f.seriesA+'/dictionaries/'+emptyLang,p);const empty=await p.getByText('この言語に公開中の単語はありません。',{exact:true}).count()===1;
   await open('/series/'+f.seriesA+'/settings/'+cat,p);const sort=p.getByLabel('並び順');await sort.selectOption('title');const asc=await links.evaluateAll(es=>es.map(e=>e.querySelector('.card-link-title').textContent));let descOrder=false;if(await sort.locator('option[value="title-desc"]').count()){await sort.selectOption('title-desc');descOrder=JSON.stringify(await links.evaluateAll(es=>es.map(e=>e.querySelector('.card-link-title').textContent)))===JSON.stringify(['Zulu','Alpha'])}
   return result({'語義短文':summary,'同義品詞条件':match,'綴り品詞条件':spelling,'検索解除':reset,'名称降順':descOrder&&JSON.stringify(asc)===JSON.stringify(['Alpha','Zulu']),'件数空状態':empty&&noResults&&countZero});
  }finally{await browser.close()}}
 };
}
