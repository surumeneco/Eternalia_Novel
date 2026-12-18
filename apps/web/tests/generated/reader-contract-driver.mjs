import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const yes=x=>x?'適合':'不適合';
export async function openFixture(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  const author=await browser.newContext({locale:'ja-JP'}),anon=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
  await author.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  const request=async(method,path,data)=>{const r=await author.request.fetch(base+path,{method,headers:{Origin:base},...(data===undefined?{}:{data})});assert.ok(r.ok(),method+' '+path+' '+r.status()+' '+await r.text());return r.json();};
  const create=async(kind,parentId,title,body='',details={})=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title,body,details}})).id;
  const get=async id=>(await request('GET','/api/admin/nodes')).find(n=>n.id===id);
  const publish=async id=>request('POST','/api/admin/nodes/'+id+'/publish',{expectedRevision:(await get(id)).revision});
  const tag=async(seriesId,name)=>request('POST','/api/admin/series/'+seriesId+'/masters/tags',{group:'reader-verification',name,order:0});
  const ready=async(page)=>page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
  return {base,f,browser,author,anon,request,create,get,publish,tag,ready};
}
export async function observeReaderContract(){
  const {base,f,browser,author,anon,create,publish,tag,ready}=await openFixture();
  const p='reader-ia-'+randomUUID().slice(0,8);
  try{
    const root=await create('series',null,p),cat=await create('category',root,p+'-category'),other=await create('category',root,p+'-other');
    const label=p+'-tag',tagId=(await tag(root,label)).id;
    const z=await create('tip',cat,p+'-z','shared '+p,{tagIds:JSON.stringify([tagId])});
    const a=await create('tip',cat,p+'-a','shared '+p);
    const m=await create('tip',cat,p+'-m','unrelated',{tagIds:JSON.stringify([tagId])});
    const hidden=await create('tip',cat,p+'-hidden','secret'),outside=await create('tip',other,p+'-outside','secret');
    const sec=await create('tipSection',z,p+'-section','body:'+p+'-section');
    for(const id of [root,cat,other,z,a,m,outside,sec])await publish(id);
    const page=await anon.newPage(),path='/series/'+root+'/settings/'+cat;
    await page.goto(base+path);await page.locator('main').getByRole('heading',{name:p+'-category',exact:true}).waitFor();await ready(page);
    const main=page.locator('main'),q=main.getByLabel('設定を検索',{exact:true}),t=main.getByLabel('タグ',{exact:true}),s=main.getByLabel('並び順',{exact:true}),links=main.locator('.domain-list > li > .card-link .card-link-title');
    const titles=()=>links.allTextContents();
    const waitTitles=async expected=>{try{await page.waitForFunction(v=>JSON.stringify([...document.querySelectorAll('main .domain-list > li > .card-link .card-link-title')].map(x=>x.textContent))===JSON.stringify(v),expected,{timeout:3500});return eq(await titles(),expected);}catch{return false;}};
    const initialAsc=await waitTitles([p+'-a',p+'-m',p+'-z']);
    await q.fill(p+'-a');const nameSearch=await waitTitles([p+'-a']);
    await q.fill(p+'-section');const itemSearch=await waitTitles([p+'-z']);
    await q.fill('');await t.selectOption(label);const tags=await waitTitles([p+'-m',p+'-z']);
    await q.fill('shared');const combined=await waitTitles([p+'-z']);
    await q.fill('');await s.selectOption('title');const taggedAsc=await waitTitles([p+'-m',p+'-z']);
    await s.selectOption('title-desc');const taggedDesc=await waitTitles([p+'-z',p+'-m']);
    await t.selectOption('');await s.selectOption('title');const asc=await waitTitles([p+'-a',p+'-m',p+'-z']);
    await s.selectOption('title-desc');const desc=await waitTitles([p+'-z',p+'-m',p+'-a']);
    const privacy=!(await titles()).includes(p+'-hidden')&&!(await titles()).includes(p+'-outside')&&(await anon.request.get(base+'/api/public/items/'+hidden)).status()===404;
    await page.goto(base+path+'/'+z);const section=page.locator('main details.setting-section[open]');await section.waitFor();
    const sectionVisible=(await section.innerText()).includes('body:'+p+'-section')&&await page.locator('main .setting-section-toc a').count()===1;
    const lang='/series/'+f.seriesA+'/dictionaries/'+f.language;
    await page.goto(base+lang+'/details');await page.locator('main article').waitFor();
    const grammar=await page.locator('main article a[href="'+lang+'/grammar/'+f.grammar+'"]').count()===1;
    const observations={initialAsc,nameSearch,itemSearch,tags,combined,taggedAsc,taggedDesc,asc,desc,privacy,sectionVisible,grammar};
    console.log('reader required IA observations',JSON.stringify(observations));
    return {'出力.名称項目検索':yes(nameSearch&&itemSearch),'出力.タグ絞込':yes(tags&&combined),'出力.名称順':yes(initialAsc&&taggedAsc&&taggedDesc&&asc&&desc),'出力.非公開除外':yes(privacy),'出力.設定項目本文':yes(sectionVisible),'出力.文法導線':yes(grammar)};
  }finally{await browser.close();}
}
export function createDriver(){return{async prepare(){},async observeState(){return{}},async trigger(name,input){assert.equal(name,'公開資料閲覧');assert.equal(input['入力.操作'],'正規設定集と辞書');return observeReaderContract();}}}
