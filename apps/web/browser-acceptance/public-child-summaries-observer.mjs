/** PB-19: actual public tree, API writes and anonymous browser projections. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
export async function observePublicChildSummaries(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const author=await browser.newContext(),reader=await browser.newContext({locale:'ja-JP',timezoneId:'America/Los_Angeles',viewport:{width:390,height:844}});
    await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='aggregate-'+randomUUID();
    const write=async(method,path,data)=>{const response=await author.request.fetch(base+path,{method,headers:{Origin:base},data});assert.ok(response.ok(),method+' '+path+' '+await response.text());return response.json();};
    const read=()=>write('GET','/api/admin/nodes');
    const get=async id=>(await read()).find(n=>n.id===id);
    const make=async(kind,parentId,suffix,details={})=>(await write('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+suffix,body:'',details}})).id;
    const op=async(id,operation,fields={})=>write('POST','/api/admin/nodes/'+id+'/'+operation,{expectedRevision:(await get(id)).revision,...fields});
    async function add(kind,parent,suffix,details={}){const id=await make(kind,parent,suffix,details);await op(id,'publish');return id;}
    const old=Date.parse('2001-01-01T01:02:00Z'), newer=old+86400000;
    async function pair(kind,parent,label){
      const a=await add(kind,parent,label+'-publication'), b=await add(kind,parent,label+'-update');
      await op(a,'visibility',{isPublic:true,publicSince:newer});await op(b,'visibility',{isPublic:true,publicSince:old});
      // Ensure independent maxima regardless of millisecond tie during fixture writes.
      await op(b,'publish');
      const [aa,bb]=await Promise.all([get(a),get(b)]);assert.ok(bb.published.publishedAt>aa.published.publishedAt);
      const draft=await get(a);await write('PATCH','/api/admin/nodes/'+a,{expectedRevision:draft.revision,content:{...draft.draft,title:prefix+'-SECRET-DRAFT-'+label}});
      return [a,b];
    }
    const s=await add('series',null,'world'),v=await add('volume',s,'book'),p=await add('part',v,'part'),p2=await add('part',v,'second-part');
    const [a,b]=await pair('chapter',p,'chapter');const c=await add('chapter',p2,'single-chapter');await op(c,'visibility',{isPublic:true,publicSince:old-86400000});
    const blocked=await add('part',v,'SECRET-PART');await add('chapter',blocked,'SECRET-ANCESTOR-CHAPTER');await op(blocked,'visibility',{isPublic:false,publicSince:null});
    const future=await add('chapter',p,'SECRET-SCHEDULED');await op(future,'visibility',{isPublic:true,publicSince:Date.parse('2099-01-01T00:00:00Z')});
    const cat=await add('category',s,'category',{presets:'[]'}),empty=await add('category',s,'empty-category',{presets:'[]'});
    const [tipA,tipB]=await pair('tip',cat,'tip');await add('tipSection',tipB,'visible-section');
    const hidden=await add('tip',cat,'SECRET-HIDDEN-TIP');await op(hidden,'visibility',{isPublic:false,publicSince:null});await make('tip',cat,'SECRET-UNPUBLISHED');
    const language=await add('language',s,'language'),[wordA,wordB]=await pair('word',language,'word');await add('grammar',language,'visible-grammar');
    const other=await add('series',null,'other-world'),ov=await add('volume',other,'other-book'),opart=await add('part',ov,'other-part');await add('chapter',opart,'SECRET-OTHER-SERIES');
    const response=await reader.request.get(base+'/api/public/series/'+s+'/tree');assert.equal(response.status(),200);
    const tree=await response.json(),snapshot=await read(),known=new Map(snapshot.map(n=>[n.id,n]));
    const publicDate=tree.every(n=>n.publicSince===known.get(n.id).publicSince&&n.publishedAt===known.get(n.id).published.publishedAt);
    const secrets=[prefix+'-SECRET-DRAFT',prefix+'-SECRET-ANCESTOR',prefix+'-SECRET-SCHEDULED',prefix+'-SECRET-HIDDEN',prefix+'-SECRET-UNPUBLISHED',prefix+'-SECRET-PART',prefix+'-SECRET-OTHER'];
    let privacy=!secrets.some(x=>JSON.stringify(tree).includes(x))&&!tree.some(n=>'draft' in n||'updatedAt' in n||'revision' in n);
    const page=await reader.newPage(),root='/series/'+s,story=root+'/stories',vol=story+'/'+v,part=vol+'/parts/'+p,settings=root+'/settings',dict=root+'/dictionaries';
    async function visit(path,title){const r=await page.goto(base+path);assert.equal(r.status(),200);await page.locator('main').getByText(title,{exact:true}).first().waitFor();const body=await page.locator('main').innerText();privacy&&=!secrets.some(x=>body.includes(x));}
    const iso=t=>new Date(t).toISOString();
    function pathFor(id){const n=known.get(id);if(n.kind==='chapter')return vol+'/parts/'+n.parentId+'/chapters/'+id;if(n.kind==='tip')return settings+'/'+cat+'/'+id;return dict+'/'+language+'/words/'+id;}
    const summary=id=>page.locator('[data-reader-summary="'+id+'"]');
    async function check(parent,pub,upd){const s=summary(parent);if(await s.count()!==1)return false;
      const links=s.locator('a');if(await links.count()!==(pub===upd?1:2))return false;
      for(const [kind,id,instant] of [['publication',pub,known.get(pub).publicSince],['update',upd,known.get(upd).published.publishedAt]]){
        const time=s.locator('time[data-summary-date="'+kind+'"]');if(await time.count()!==1||await time.getAttribute('datetime')!==iso(instant))return false;
        const row=time.locator('xpath=ancestor::li[1]');const link=row.locator('a');if(await link.count()!==1||await link.getAttribute('href')!==pathFor(id)||await link.innerText()!==known.get(id).published.value.title)return false;
        if(!(await row.innerText()).includes(kind==='publication'&&pub!==upd?'最新公開':'最終更新'))return false;
        if(await row.locator('time[datetime]').count()!==2)return false;
        const expected=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(instant));if(await time.innerText()!==expected)return false;
      }return true;
    }
    await visit(story,prefix+'-book');const volumeOk=await check(v,a,c);
    await visit(vol,prefix+'-part');const partOk=await check(p,a,b),same=await check(p2,c,c);
    await visit(settings,prefix+'-category');const tipOk=await check(cat,tipA,tipB);
    const count=summary(cat).locator('[data-public-setting-count]'),zero=summary(empty).locator('[data-public-setting-count]');
    const countOk=await count.count()===1&&await count.innerText()==='公開設定数：2'&&await zero.count()===1&&await zero.innerText()==='公開設定数：0'&&await summary(empty).locator('a').count()===0;
    const zeroCard=zero.locator('xpath=ancestor::li[contains(@class,"reader-record")][1]');
    assert.equal(await zeroCard.locator('a').count(),1);
    await zero.click();
    await page.waitForURL(base+settings+'/'+empty,{timeout:5000});
    const studio=await author.newPage();studio.setDefaultTimeout(8000);
    await studio.goto(base+settings);
    const includePrivate=studio.getByRole('switch',{name:'未公開・非公開も表示'});
    const categoryCount=studio.locator('[data-reader-summary="'+cat+'"] [data-public-setting-count]');
    await categoryCount.getByText('公開設定数：2',{exact:true}).waitFor();
    await includePrivate.check();
    await categoryCount.getByText('表示対象の設定数：4',{exact:true}).waitFor();
    const privateSummary=studio.locator('[data-reader-summary="'+cat+'"]');
    assert.deepEqual(await privateSummary.locator('li a').allTextContents(),
      [known.get(tipB).published.value.title,known.get(tipA).published.value.title],
      'the count expands, but both latest links remain the live public children');
    assert.equal(await privateSummary.locator('li .publication-status').count(),0);
    await studio.locator('main .card-link[href="'+settings+'/'+cat+'"]').click();
    for(const [status,label,color] of [['private','非公開','rgb(255, 186, 140)'],['unpublished','未公開','rgb(204, 204, 204)']]){
      const state=studio.locator('main .domain-list .publication-status[data-state="'+status+'"]').first();
      await state.waitFor();
      assert.equal(await state.innerText(),label);
      assert.equal(await state.evaluate(el=>getComputedStyle(el).color),color);
    }
    await studio.goBack();
    await categoryCount.getByText('表示対象の設定数：4',{exact:true}).waitFor();
    await includePrivate.uncheck();
    await categoryCount.getByText('公開設定数：2',{exact:true}).waitFor();
    await studio.goto(base+'/admin');
    const main=studio.locator('main');
    assert.equal(await main.getByRole('link',{name:'シリーズ管理',exact:true}).getAttribute('href'),'/admin/series');
    await studio.goto(base+'/admin/series/'+s);
    for(const [name,path] of [['ストーリー','stories'],['設定集','settings'],['辞書','dictionaries'],['年表','timeline']]){
      const href=await main.getByRole('link',{name:name+'管理',exact:true}).getAttribute('href');
      assert.equal(href,'/admin/series/'+s+'/'+path);
      assert.equal(await studio.locator('header').getByRole('link',{name,exact:true}).getAttribute('href'),root+'/'+path);
    }
    await visit('/search?series='+s+'&q='+prefix+'-chapter-publication',prefix+'-chapter-publication');
    const context=page.locator('#result-context-'+a);
    const arrow=context.locator('i.bi-chevron-right');
    assert.deepEqual(await arrow.evaluate(el=>[getComputedStyle(el).marginLeft,getComputedStyle(el).marginRight]),['6px','6px']);
    assert.ok((await context.textContent()).includes(prefix+'-book')&&(await context.textContent()).includes(prefix+'-part'));
    await visit(dict,prefix+'-language');const wordOk=await check(language,wordA,wordB);
    await visit(part,prefix+'-chapter-publication');const chapterList=page.locator('.domain-list > li').filter({has:page.locator('.card-link[href="'+pathFor(a)+'"]')});
    const listDates=await chapterList.locator('time[datetime]').evaluateAll(ts=>ts.map(t=>t.getAttribute('datetime')));
    await visit(pathFor(a),prefix+'-chapter-publication');const detailDates=await page.locator('main time[datetime]').evaluateAll(ts=>ts.map(t=>t.getAttribute('datetime')));
    const expected=[iso(known.get(a).publicSince),iso(known.get(a).published.publishedAt)];
    const dates=expected.every(t=>listDates.includes(t)&&detailDates.includes(t));
    const stable=ns=>JSON.stringify([...ns].sort((a,b)=>a.id.localeCompare(b.id)));
    privacy&&=stable(snapshot)===stable(await read());
    const out={'出力.公開開始日時投影':publicDate,'出力.編部最新章':volumeOk&&partOk,'出力.カテゴリ公開設定数':countOk,'出力.カテゴリ最新設定':tipOk,'出力.言語最新単語':wordOk,'出力.同一対象一リンク':same,'出力.非公開と下書き秘匿':privacy,'出力.公開日時と更新日時の表示':dates};
    console.log('public child summaries observed',JSON.stringify(out));return out;
  }finally{await browser.close();}
}
