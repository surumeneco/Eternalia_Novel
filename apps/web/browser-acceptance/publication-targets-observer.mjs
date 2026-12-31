/** U26/A-PB07: identify each publication target, avoid equivalent actions, preserve distinct private-word action. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

export async function observePublicationTargets() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const out=Object.fromEntries(['個別操作一意','管理行操作一意','全種別個別所属','全種別管理行所属','取消無変更','正規経路'].map(k=>['出力.'+k,true]));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='pub-targets-'+randomUUID();
    const request=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers:{Origin:base},data});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
    const nodes=()=>request('GET','/api/admin/nodes');
    const get=async id=>(await nodes()).find(n=>n.id===id);
    const make=async(kind,parentId,suffix,details={})=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+suffix,body:suffix,details}})).id;
    const mutate=async(id,op,fields={})=>request('POST','/api/admin/nodes/'+id+'/'+op,{expectedRevision:(await get(id)).revision,...fields});
    const s=await make('series',null,'world'), v=await make('volume',s,'book'), p=await make('part',v,'part'), c=await make('chapter',p,'chapter');
    const category=await make('category',s,'category',{presets:'[]'}), tip=await make('tip',category,'tip'), section=await make('tipSection',tip,'section');
    const noun=randomUUID();
    const language=await make('language',s,'language',{characters:'[]',wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''}])}), word=await make('word',language,'word',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:noun,definition:'意味',etymologies:[]}])}), grammar=await make('grammar',language,'grammar');
    const period=await make('periodization',s,'period'), event=await make('event',period,'event',{year:'12'});
    const first=await make('tip',category,'first'), privateWord=await make('word',language,'private-word',{meanings:'[]'});
    await mutate(privateWord,'visibility',{isPublic:false,publicSince:null});
    const root='/admin/series/'+s;
    const items=[
      [s,'/edit',[]],[v,'/stories/volumes/'+v+'/edit',[]],[p,'/stories/parts/'+p+'/edit',[v]],[c,'/stories/chapters/'+c+'/edit',[v,p]],
      [category,'/settings/categories/'+category+'/edit',[]],[tip,'/settings/tips/'+tip+'/edit',[category]],[section,'/settings/tips/'+tip+'/edit?section='+section,[category,tip]],
      [language,'/dictionaries/languages/'+language+'/edit',[]],[word,'/dictionaries/words/'+word+'/edit',[language]],[grammar,'/dictionaries/grammar/'+grammar+'/edit',[language]],
      [period,'/timeline/periods/'+period+'/edit',[]],[event,'/timeline/events/'+event+'/edit',[period]],
    ];
    for(const [id] of items)await mutate(id,'publish');
    const future=Date.parse('2099-02-03T00:15:00Z');
    for(const [id] of items)await mutate(id,'visibility',{isPublic:false,publicSince:future});
    const before=new Map((await nodes()).map(n=>[n.id,n]));
    const page=await ctx.newPage(), grid=await ctx.newPage();
    let sent=0;for(const pg of [page,grid])pg.on('request',r=>{if(r.method()==='POST'&&/\/api\/admin\/nodes\/[^/]+\/(visibility|publish)$/.test(new URL(r.url()).pathname))sent++;});
    await grid.goto(base+root+'/publication');
    const row=id=>grid.locator('.publication-row').filter({has:grid.locator('input[type=checkbox][value="'+id+'"]')});
    await row(v).waitFor();
    out['出力.正規経路']=(await grid.getByRole('link',{name:'シリーズ管理へ戻る',exact:true}).getAttribute('href'))===root;
    const titles=ids=>ids.map(id=>before.get(id).draft.title);
    const checkTarget=(text,id,parents,scheduled)=>{
      const expected=titles([...parents,id]);
      let prev=-1;
      for(const title of expected){const position=text.indexOf(title,prev+1);if(position<0)return false;prev=position;}
      return (id===s||!text.includes(before.get(s).draft.title))&&(!scheduled||text.includes('2099'));
    };
    async function inspect(pg,buttons,id,parents,labels,scheduled){
      const individual=pg===page;
      const names=await buttons.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-label')||b.textContent.trim()));
      if(!individual)for(const name of names)assert.ok(name.includes(before.get(id).draft.title),name);
      const actions=names.map(name=>name.split(' - ')[0]);
      const expected=labels.flatMap(l=>l==='公開する'?individual?['今すぐ公開','公開予約']:[scheduled?'公開に戻す':'原稿を公開']:[l]);
      if(individual){expected.push('日付をリセット');if(id===s)expected.push('日時を設定');}
      const unique=JSON.stringify(actions.slice().sort())===JSON.stringify(expected.sort());
      const verb=labels.includes('公開する')?individual?scheduled?'公開予約':'今すぐ公開':scheduled?'公開に戻す':'原稿を公開':'非公開のまま原稿を反映';
      assert.ok(actions.includes(verb),JSON.stringify({id,actions,verb}));
      const action=buttons.nth(actions.indexOf(verb));
      await action.click();
      const dialog=pg.locator('dialog.eternalia-dialog[open]');await dialog.waitFor();
      const target=await dialog.locator('.dialog-targets').innerText();
      const context=checkTarget(target,id,parents,scheduled);
      await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();await dialog.waitFor({state:'hidden'});
      return [unique,context];
    }
    for(const [id,path,parents] of items){
      await page.goto(base+root+path);
      const editor=page.locator(id===section?'.section-draft':'.publication-editor');await editor.waitFor();
      if(id===section)await editor.locator('button:has(.bi-calendar-plus)').click();
      const labels=id===word?['公開する','非公開のまま原稿を反映']:['公開する'];
      const [unique,context]=await inspect(page,editor.locator(id===section?'.date-actions button':'.action-row button'),id,parents,labels,true);
      out['出力.個別操作一意']&&=unique;out['出力.全種別個別所属']&&=context;
      if(id===s)continue;
      const [rowUnique,rowContext]=await inspect(grid,row(id).locator('.publication-actions button'),id,parents,labels,true);
      out['出力.管理行操作一意']&&=rowUnique;out['出力.全種別管理行所属']&&=rowContext;
      out['出力.正規経路']&&=(await row(id).locator('.publication-summary a').getAttribute('href'))===root+path;
    }
    for(const [id,path,parents,labels] of [[first,'/settings/tips/'+first+'/edit',[category],['公開する']],[privateWord,'/dictionaries/words/'+privateWord+'/edit',[language],['非公開のまま原稿を反映']]]){
      await page.goto(base+root+path);const editor=page.locator('.publication-editor');await editor.waitFor();
      const [unique,context]=await inspect(page,editor.locator('.action-row button'),id,parents,labels,false);
      out['出力.個別操作一意']&&=unique;out['出力.全種別個別所属']&&=context;
      const [rowUnique,rowContext]=await inspect(grid,row(id).locator('.publication-actions button'),id,parents,labels,false);
      out['出力.管理行操作一意']&&=rowUnique;out['出力.全種別管理行所属']&&=rowContext;
    }
    const after=new Map((await nodes()).map(n=>[n.id,n]));
    out['出力.取消無変更']=sent===0&&[...items.map(([id])=>id),first,privateWord].every(id=>JSON.stringify(after.get(id))===JSON.stringify(before.get(id)));
    console.log('publication targets observed',JSON.stringify(out));return out;
  } finally {await browser.close();}
}
