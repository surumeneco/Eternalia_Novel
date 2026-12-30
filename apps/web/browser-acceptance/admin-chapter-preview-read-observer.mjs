import { seedLegacyNotes } from './legacy-draft-fixture.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { selectUiLanguage } from './ui-language.mjs';

const api=(series,id)=>'/api/admin/series/'+encodeURIComponent(series)+'/chapters/'+encodeURIComponent(id)+'/preview';
const ui=(series,id)=>'/admin/series/'+encodeURIComponent(series)+'/stories/chapters/'+encodeURIComponent(id)+'/preview';
const eq=(a,b)=>{try{assert.deepEqual(a,b);return true}catch{return false}};
const sorted=xs=>xs.slice().sort((a,b)=>a.id.localeCompare(b.id));
export async function observeAdminChapterPreviewRead(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anon=await browser.newContext(),outsider=await browser.newContext();
    await outsider.addCookies([{name:'eternalia_author',value:f.outsiderToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='preview-read-'+randomUUID(),heavy='UNRELATED-'+prefix+'-'+ 'x'.repeat(60000);
    const post=async(path,data,status=200)=>{const r=await ctx.request.post(base+path,{headers:{Origin:base},data});assert.equal(r.status(),status,await r.text());return r.json()};
    const add=async(kind,parentId,title,body=heavy,details={})=>(await post('/api/admin/nodes',{kind,parentId,content:{title,body,details}},201)).id;
    const foreign=await add('series',null,prefix+'-foreign'),volume=await add('volume',foreign,prefix+'-volume'),part=await add('part',volume,prefix+'-part');
    await add('chapter',part,prefix+'-other');await add('chapter',f.part,prefix+'-sibling');
    const deleted=await add('chapter',f.part,prefix+'-deleted');
    await post('/api/admin/nodes/'+deleted+'/soft-delete',{expectedRevision:1});
    const publishedTitle=prefix+'-published',draftTitle=prefix+'-draft',pages=[prefix+'-one',prefix+'-two'];
    const id=await add('chapter',f.part,publishedTitle,prefix+'-PUBLIC-ONLY');
    await post('/api/admin/nodes/'+id+'/publish',{expectedRevision:1});
    const snapshot=async()=>{const r=await ctx.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return {bytes:(await r.body()).length,nodes:await r.json()}};
    // Retain a published snapshot while hiding it from the independent public recent feed.
    // Otherwise the common layout legitimately serializes the public snapshot in SSR.
    const published=(await snapshot()).nodes.find(n=>n.id===id);
    await post('/api/admin/nodes/'+id+'/visibility',{expectedRevision:published.revision,isPublic:false,publicSince:published.publicSince});
    const current=(await snapshot()).nodes.find(n=>n.id===id);
    assert.equal(current.isPublic,false);assert.ok(current.published);
    const recent=await anon.request.get(base+'/api/public/recent');assert.equal(recent.status(),200);
    assert.ok(!(await recent.text()).includes(prefix+'-PUBLIC-ONLY'));
    const patch=await ctx.request.patch(base+'/api/admin/nodes/'+id,{headers:{Origin:base},data:{expectedRevision:current.revision,content:{title:draftTitle,body:pages.join('[[page]]'),pages,details:{}}}});
    assert.equal(patch.status(),200,await patch.text());
    await seedLegacyNotes({[id]:prefix+'-DETAIL-ONLY'});
    const before=await snapshot(),target=before.nodes.find(n=>n.id===id);
    const seriesTitle=before.nodes.find(n=>n.id===f.seriesA).draft.title;
    const expected={seriesId:f.seriesA,seriesTitle,chapterId:id,draft:{title:target.draft.title,body:target.draft.body,pages:target.draft.pages}};
    const response=await ctx.request.get(base+api(f.seriesA,id)),supported=response.status()===200;
    if(!supported)assert.equal(response.status(),404);
    let exact=false,legacyProjection=false,protectedScope=false,bytes=null,noStore=false;
    if(supported){
      const received=await response.json();
      exact=eq(received,{chapter:expected});
      const {seriesTitle:_observedTitle,...legacyChapter}=received.chapter??{};
      const {seriesTitle:_expectedTitle,...legacyExpected}=expected;
      legacyProjection=eq(legacyChapter,legacyExpected);
      bytes=(await response.body()).length;noStore=response.headers()['cache-control']==='no-store';
      const absent=await Promise.all([[f.seriesB,id],[foreign,id],[f.seriesA,deleted],[f.seriesA,f.part],[f.seriesA,randomUUID()],['invalid',id],[f.seriesA,'invalid']].map(async ([s,c])=>{const r=await ctx.request.get(base+api(s,c));return r.status()===200&&eq(await r.json(),{chapter:null})}));
      const denied=await Promise.all([anon,outsider].map(c=>c.request.get(base+api(f.seriesA,id))));
      protectedScope=absent.every(Boolean)&&denied.every(r=>r.status()===401);
    }
    const page=await ctx.newPage(),requests=[],writes=[];
    page.on('request',r=>{const u=new URL(r.url());if(u.origin!==base||!u.pathname.startsWith('/api/'))return;if(r.method()==='GET')requests.push(u.pathname);else if(!['HEAD','OPTIONS'].includes(r.method()))writes.push(u.pathname)});
    // useFetch may resolve entirely in SSR: capture the actual HTML payload
    // as well as browser requests, rather than requiring a client-side GET.
    const loaded=await page.goto(base+ui(f.seriesA,id));assert.ok(loaded.ok());
    const html=await loaded.text();
    const ssrOverfetch=html.includes('UNRELATED-'+prefix)||html.includes(prefix+'-PUBLIC-ONLY')||html.includes(prefix+'-DETAIL-ONLY');
    await page.locator('.rich-body').first().waitFor();await page.waitForFunction(()=>!!document.querySelector('.reading-pages[data-position="top"]'));
    const titleOk=await page.getByRole('heading',{name:draftTitle,exact:true}).isVisible();
    const root='/admin/series/'+f.seriesA, editor=root+'/stories/chapters/'+id+'/edit';
    const messages={ja:{home:'ホーム',admin:'管理ホーム',series:'シリーズ',stories:'ストーリー',chapter:'章',preview:'下書きプレビュー',back:'編集に戻る'},en:{home:'Home',admin:'Administration',series:'Series',stories:'Stories',chapter:'Chapter',preview:'Draft preview',back:'Return to editor'}};
    async function locationState(p){
      return p.evaluate(()=>({
        crumbs:[...document.querySelectorAll('main .topic-path li')].map(li=>({label:li.textContent.trim(),to:li.querySelector('a')?.getAttribute('href')??null,current:li.querySelector('[aria-current="page"]')!==null})),
        headings:[...document.querySelectorAll('main h1')].map(h=>h.textContent.trim()),
        title:document.title
      }));
    }
    const crumb=(label,to=null)=>({label,to,current:to===null});
    function expectedLocation(m,available,authorized=true){
      if(available){
        const part=before.nodes.find(n=>n.id===target.parentId);
        const volume=before.nodes.find(n=>n.id===part.parentId);
        const basePath='/series/'+f.seriesA,story=basePath+'/stories',v=story+'/'+volume.id;
        return [crumb(m.home,'/'),crumb(seriesTitle,basePath),crumb(m.stories,story),crumb(volume.published.value.title,v),
          crumb(part.published.value.title,v+'/parts/'+part.id),crumb(draftTitle)];
      }
      return [crumb(m.home,'/'),...(authorized?[crumb(m.admin,'/admin'),crumb(m.series,'/admin/series')]:[]),
        ...(available?[crumb(seriesTitle,root),crumb(m.stories,root+'/stories'),crumb(m.chapter,root+'/stories/chapters'),crumb(m.chapter+'：'+draftTitle,editor)]:[]),crumb(m.preview)];
    }
    async function correctLocation(p,m,available,authorized=true){
      const v=await locationState(p);
      const ok=eq(v.crumbs,expectedLocation(m,available,authorized))&&eq(v.headings,[available?draftTitle:m.preview])&&v.title===(available?draftTitle:m.preview)+' — Eternalia';
      if(!ok)console.log('PREVIEW_LOCATION_MISMATCH',JSON.stringify({available,authorized,actual:v,expected:expectedLocation(m,available,authorized)}));
      return ok;
    }
    const jaLocation=await correctLocation(page,messages.ja,true)&&await page.getByRole('link',{name:messages.ja.back,exact:true}).getAttribute('href')===editor;
    const first=await page.locator('.rich-body').innerText();
    await page.locator('.reading-pages[data-position="top"]').getByRole('button',{name:'次のページ'}).click();
    const second=await page.locator('.rich-body').innerText(),saved=await page.getByText('保存済みの下書き',{exact:true}).isVisible();
    const visible=titleOk&&saved&&await page.locator('.chapter-navigation .chapter-contents').count()===1&&first.includes(pages[0])&&second.includes(pages[1])&&!first.includes('PUBLIC-ONLY');
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const full=requests.filter(x=>x==='/api/admin/nodes').length,dedicated=requests.filter(x=>x===api(f.seriesA,id)).length;
    await selectUiLanguage(page,'en');
    await page.getByText('Saved draft',{exact:true}).waitFor();
    const enLocation=await correctLocation(page,messages.en,true)&&await page.getByRole('link',{name:messages.en.back,exact:true}).getAttribute('href')===editor;
    await selectUiLanguage(page,'ja');
    await page.goto(base+ui(f.seriesB,id));await page.getByText('対象が見つかりません。',{exact:true}).first().waitFor();
    const cross=await page.locator('.rich-content').count()===0&&!(await page.locator('main').innerText()).includes(draftTitle);
    const wrongLocation=await correctLocation(page,messages.ja,false);
    const invalidNoTarget=await page.locator('main a').evaluateAll(links=>links.every(a=>!/^\/admin\/series\/[^/]+/.test(a.getAttribute('href')??'')));
    const deniedLocation=[];
    for(const other of [anon,outsider]){
      const p=await other.newPage();await p.goto(base+ui(f.seriesA,id));
      await p.getByText('編集するには、許可された作者のDiscordアカウントで認証してください。',{exact:true}).waitFor();
      const noTarget=!(await p.locator('main').innerText()).includes(draftTitle)&&await p.locator('.rich-content').count()===0;
      const login=await locationState(p);
      const redirected=new URL(p.url()).pathname==='/login'&&eq(login.crumbs,[crumb('ホーム','/'),crumb('ログイン')])&&eq(login.headings,['ログイン'])&&login.title==='ログイン — Eternalia';
      deniedLocation.push(redirected&&noTarget);
      await p.close();
    }
    // Fail only the actual browser refresh of the scoped endpoint, leaving
    // the authorized real server and database unchanged. Exercise existing retry.
    await page.goto(base+editor);
    await page.locator('.studio-editor textarea.manuscript-body').waitFor();
    await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    const pattern=url=>url.pathname===api(f.seriesA,id);
    let injected=0;
    await page.route(pattern,route=>{injected++;console.log('PREVIEW_INJECTED',route.request().url());return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({statusCode:503,message:'fixture transport failure'})})});
    await page.locator('main a[href="'+ui(f.seriesA,id)+'"]').click();
    await page.waitForURL(url=>url.pathname===ui(f.seriesA,id));
    await page.getByText('下書きを読み込めませんでした。',{exact:true}).waitFor({timeout:15000}).catch(async e=>{throw Error(String(e)+' injected='+injected+' location='+JSON.stringify(await locationState(page))+' main='+ (await page.locator('main').innerText()).slice(0,400));});
    assert.ok(injected>0,'browser failure injection was not reached');
    const failedLocation=await correctLocation(page,messages.ja,false);
    const failedNoTarget=await page.locator('.rich-content').count()===0&&!(await page.locator('main').innerText()).includes(draftTitle);
    await page.unroute(pattern);
    await page.getByRole('button',{name:'再試行',exact:true}).click();
    await page.locator('.rich-body').first().waitFor({timeout:15000});
    const recovered=await correctLocation(page,messages.ja,true)&&(await page.locator('.rich-body').innerText()).includes(pages[0]);
    const after=await snapshot(),unchanged=eq(sorted(after.nodes),sorted(before.nodes))&&writes.length===0;
    const result={'出力.取得範囲と項目の限定':supported&&exact&&noStore&&!ssrOverfetch&&full===0,
      '出力.作者認可と不正scopeの境界':protectedScope,
      '出力.保存済み本文とプレビューの維持':visible&&cross,
      '出力.公開稿非取得と永続データの維持':unchanged&&(supported?legacyProjection:true),
      '出力.正規現在地':jaLocation&&enLocation,
      '出力.取得不能時現在地':wrongLocation&&invalidNoTarget&&deniedLocation.every(Boolean),
      '出力.失敗時再試行と秘匿':failedLocation&&failedNoTarget&&recovered};
    console.log('preview read evidence',JSON.stringify({supported,fullBytes:before.bytes,bytes,exact,noStore,ssrOverfetch,full,dedicated,protectedScope,visible,cross,unchanged}));
    console.log('PREVIEW_CONTEXT_OBSERVATIONS',JSON.stringify(result));
    console.log('PREVIEW_CONTEXT_DETAIL',JSON.stringify({legacyProjection,jaLocation,enLocation,wrongLocation,invalidNoTarget,deniedLocation,failedLocation,failedNoTarget,recovered}));
    console.log('preview read observed',JSON.stringify(result));return result;
  }finally{await browser.close()}
}
