import { seedLegacyNotes } from './legacy-draft-fixture.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

// Independent, disposable fixture; inspect actual response bodies and browser requests.
export async function observeEditorContext() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const stamp='editor-context-'+randomUUID(), rows=new Map();
  const req=async(path,token=fixture.authorToken,method='GET',data)=>{
    const response=await fetch(base+path,{method,redirect:'manual',headers:{...(token?{Cookie:'eternalia_author='+token}:{}),...(method==='GET'?{}:{Origin:base,'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});
    const text=await response.text();let json;try{json=JSON.parse(text);}catch{json=null;}
    return {status:response.status,json,text,cache:response.headers.get('cache-control'),time:Number(response.headers.get('x-eternalia-server-time'))};
  };
  async function create(kind,parentId,label,details={}){
    const content={title:stamp+'-'+label,body:stamp+'-'+label+'-body-'+ 'x'.repeat(5000),details};
    const r=await req('/api/admin/nodes',fixture.authorToken,'POST',{kind,parentId,content});assert.equal(r.status,201,r.text);
    rows.set(r.json.id,{id:r.json.id,kind,parentId,content});return r.json.id;
  }
  const s=await create('series',null,'series'), f=await create('series',null,'foreign');
  const volume=await create('volume',s,'volume'),part=await create('part',volume,'part'),chapter=await create('chapter',part,'chapter');
  const volume2=await create('volume',s,'other-volume'),part2=await create('part',volume2,'other-part');await create('chapter',part2,'other-chapter');
  const category=await create('category',s,'category',{presets:'[]'}),category2=await create('category',s,'other-category',{presets:'[]'});
  const tip=await create('tip',category,'tip'),tip2=await create('tip',category2,'other-tip');
  const section=await create('tipSection',tip,'section');await create('tipSection',tip2,'other-section');
  const noun=randomUUID(),char=randomUUID();const wordClasses=JSON.stringify([{id:noun,name:'名詞',description:''}]),characters=JSON.stringify([{id:char,glyph:'a',pronunciation:'a',canStart:true,canEnd:true,nextIds:[char]}]);
  const language=await create('language',s,'language',{wordClasses,characters}),language2=await create('language',s,'other-language',{wordClasses:'[]',characters:'[]'});
  const word=await create('word',language,'word',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:noun,definition:'語義',etymologies:[]}])}),word2=await create('word',language2,'other-word',{meanings:'[]'});
  const grammar=await create('grammar',language,'grammar');await create('grammar',language2,'other-grammar');
  const period=await create('periodization',s,'period',{relativeYears:'0'}),period2=await create('periodization',s,'other-period',{relativeYears:'12'});
  const event=await create('event',period,'event',{year:'0'});await create('event',period2,'other-event');
  const removed=await create('chapter',part,'deleted');const deleted=await req('/api/admin/nodes/'+removed+'/soft-delete',fixture.authorToken,'POST',{expectedRevision:1});assert.equal(deleted.status,200,deleted.text);
  // Snapshot title/body are different from the draft; the author UI needs the title and published parent, never the published manuscript.
  const pub=await req('/api/admin/nodes/'+chapter+'/publish',fixture.authorToken,'POST',{expectedRevision:1});assert.equal(pub.status,200,pub.text);
  const publishedRead=await req('/api/admin/nodes');assert.equal(publishedRead.status,200,publishedRead.text);
  const publishedChapter=publishedRead.json.find(n=>n.id===chapter);assert.ok(publishedChapter?.published);
  const changed=await req('/api/admin/nodes/'+chapter,fixture.authorToken,'PATCH',{expectedRevision:publishedChapter.revision,content:{...rows.get(chapter).content,title:stamp+'-draft-chapter',body:'current chapter first[[page]]second page',pages:['current chapter first','second page']}});assert.equal(changed.status,200,changed.text);
  await seedLegacyNotes(Object.fromEntries([...rows].map(([id,row])=>[id,row.content.title+'-detail'])));
  const before=await req('/api/admin/nodes');assert.equal(before.status,200,before.text);const all=new Map(before.json.map(n=>[n.id,n]));
  const edits=[['series',s,[s]],['volume',volume,[s,volume]],['part',part,[s,volume,part]],['chapter',chapter,[s,volume,part,chapter]],['category',category,[s,category]],['tip',tip,[s,category,category2,tip,tip2,section]],['tipSection',section,[s,category,tip,section]],['language',language,[s,language,grammar]],['word',word,[s,language,language2,word,word2]],['grammar',grammar,[s,language,grammar]],['periodization',period,[s,period,period2]],['event',event,[s,period,period2,event]]];
  const creates=[['volume',s,[s]],['part',volume,[s,volume]],['chapter',part,[s,volume,part]],['category',s,[s]],['tip',category,[s,category,category2,tip,tip2]],['tipSection',tip,[s,category,tip]],['language',s,[s]],['word',language,[s,language]],['grammar',language,[s,language]],['periodization',s,[s,period,period2]],['event',period,[s,period,period2]]];
  const url=(mode,kind,id,series=s)=>'/api/admin/editor-context?'+new URLSearchParams({mode,kind,id,seriesId:series});
  const read=(mode,kind,id,series=s,token=fixture.authorToken)=>req(url(mode,kind,id,series),token);
  const cases=await Promise.all([...edits.map(x=>['edit',...x]),...creates.map(x=>['create',...x])].map(async([mode,kind,id,ids])=>({mode,kind,id,ids,r:await read(mode,kind,id)})));
  const isArray=r=>r.status===200&&Array.isArray(r.json);
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const sameSet=(a,b)=>eq([...a].sort(),[...b].sort());
  const sameObject=(a,b)=>{try{assert.deepEqual(a,b);return true;}catch{return false;}};
  const expectedKeys=(c,n)=>{
    const parent=c.mode==='create'?c.id:all.get(c.id)?.parentId;
    if((c.kind==='periodization'||c.kind==='event')&&n.kind==='periodization'&&n.parentId===s)return ['relativeYears','timelineBase'];
    if(n.id!==parent)return [];
    if(c.kind==='tip'&&c.mode==='create')return ['presets'];
    if(c.kind==='word')return c.mode==='edit'?['characters','wordClasses']:['wordClasses'];
    return [];
  };
  const idsOK=c=>isArray(c.r)&&sameSet(c.r.json.map(n=>n.id),c.ids);
  const draftsOK=c=>idsOK(c)&&c.r.json.every(n=>{
    const saved=all.get(n.id);
    if(c.mode==='edit'&&n.id===c.id)return sameObject(n.draft,saved.draft);
    return !Object.hasOwn(n.draft,'body')&&!Object.hasOwn(n.draft,'pages')&&!Object.hasOwn(n.draft,'etymologySpellings')&&n.draft.title===saved.draft.title;
  });
  const contextsOK=c=>draftsOK(c)&&c.r.json.every(n=>c.mode==='edit'&&n.id===c.id||sameObject(n.draft.details,Object.fromEntries(expectedKeys(c,n).filter(k=>Object.hasOwn(all.get(n.id).draft.details,k)).map(k=>[k,all.get(n.id).draft.details[k]]))));
  const publicationOK=c=>idsOK(c)&&c.r.json.every(n=>{const saved=all.get(n.id);return n.revision===saved.revision&&n.isPublic===saved.isPublic&&n.publicSince===saved.publicSince&&n.order===saved.order&&n.parentId===saved.parentId&&n.kind===saved.kind&&(saved.published===null?n.published===null:n.published!==null&&sameObject(n.published.value,{title:saved.published.value.title})&&n.published.parentId===saved.published.parentId&&n.published.publishedAt===saved.published.publishedAt);});
  const invalid=await Promise.all([read('edit','chapter',chapter,f),read('edit','word',chapter),read('edit','chapter',randomUUID()),read('edit','chapter',removed),read('create','category',category),read('create','word',language,f)]);
  const anon=await read('edit','chapter',chapter,s,null), outsider=await read('create','word',language,s,fixture.outsiderToken);
  const browser=await chromium.launch({headless:true});let fullGets=0,visible=false;
  try{
    const author=await browser.newContext();await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await author.newPage();page.on('request',r=>{if(r.method()==='GET'&&new URL(r.url()).pathname==='/api/admin/nodes')fullGets++;});
    await page.goto(base+'/admin/series/'+s+'/stories/chapters/'+chapter+'/edit');await page.getByRole('heading',{name:stamp+'-draft-chapter'+'を編集',exact:true}).waitFor();
    const firstPage=await page.locator('textarea.manuscript-body').inputValue();
    await page.goto(base+'/admin/series/'+s+'/create/word/'+language);await page.locator('form.create-form').waitFor();
    const pos=await page.getByRole('combobox',{name:'新しい意味の品詞'}).locator('option').allTextContents();
    visible=firstPage==='current chapter first'&&pos.includes('名詞');
  }finally{await browser.close();}
  const output={'出力.正規編集数':cases.filter(c=>c.mode==='edit'&&idsOK(c)).length,'出力.正規作成数':cases.filter(c=>c.mode==='create'&&idsOK(c)).length,'出力.必要な下書きのみ':cases.every(draftsOK),'出力.必要な文脈のみ':cases.every(contextsOK),'出力.公開情報と改訂':cases.every(publicationOK),'出力.境界拒否':invalid.every(r=>isArray(r)&&r.json.length===0),'出力.非作者拒否':anon.status===401&&outsider.status===401,'出力.キャッシュ時刻':cases.every(c=>c.r.cache==='no-store'&&Number.isSafeInteger(c.r.time)&&c.r.time>0),'出力.画面全件取得数':fullGets,'出力.画面入力一致':visible};
  console.log('editor context observed',JSON.stringify(output));console.log('editor context evidence',JSON.stringify({legacyBytes:Buffer.byteLength(before.text),cases:cases.map(c=>({mode:c.mode,kind:c.kind,status:c.r.status,rows:Array.isArray(c.r.json)?c.r.json.length:null,bytes:Buffer.byteLength(c.r.text),ids:idsOK(c),drafts:draftsOK(c),context:contextsOK(c),publication:publicationOK(c)}))}));return output;
}
