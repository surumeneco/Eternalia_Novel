/** W03 / AC-79,80,82,92,95: exploratory verification.
 * Runs against a fresh disposable HTTP acceptance fixture; creates isolated test series only.
 * This is not a generated CAT Gate or manual acceptance.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
assert.notEqual(process.env.NODE_ENV, 'production');
const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;
assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
const root = '/series/' + fixture.seriesA;
const foreign = '/series/' + fixture.seriesB;
const story = root + '/stories';
const volume = story + '/' + fixture.volume;
const part = volume + '/parts/' + fixture.part;
const chapter = part + '/chapters/' + fixture.chapter;
const settings = root + '/settings';
const category = settings + '/' + fixture.category;
const tip = category + '/' + fixture.tip;
const dictionaries = root + '/dictionaries';
const language = dictionaries + '/' + fixture.language;
const timeline = root + '/timeline';
const period = timeline + '/periods/' + fixture.period;
const event = period + '/events/' + fixture.event;

async function withReader(run) {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage();
    await page.goto(base + '/');
    await page.locator('main a[href="' + root + '"]').first().waitFor();
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await run(page);
  } finally { await browser.close(); }
}
async function clickPath(page, path, title) {
  const link = page.locator('main a[href="' + path + '"]').first();
  await link.waitFor();
  await link.click();
  await page.waitForURL(url => url.pathname === path);
  if (title) await page.locator('main').getByRole('heading', {name: title, exact: true}).waitFor();
  assert.equal(await page.locator('main [role="alert"]').count(), 0, path);
}
const title = suffix => fixture.prefix + '-' + suffix;

test('AC-79/92: actual links traverse story hierarchy and exclude the scheduled chapter', {timeout: 90000}, async () => {
  await withReader(async page => {
    await clickPath(page, root, title('world-A'));
    await clickPath(page, story, 'ストーリー');
    await clickPath(page, volume, title('book-A'));
    await clickPath(page, part, title('part-A'));
    assert.equal(await page.locator('main a[href="' + part + '/chapters/' + fixture.scheduled + '"]').count(), 0);
    await clickPath(page, chapter, title('chapter-A'));
    assert.ok((await page.locator('main').innerText()).includes(title('published-body')));
    assert.ok(!(await page.locator('main').innerText()).includes(title('unpublished-draft-body')));
    const nav = page.locator('main .chapter-navigation');
    await nav.waitFor();
    assert.equal(await nav.locator('a').count(), 1, 'only the contents link, no hidden next chapter');
    assert.equal(await nav.locator('a').getAttribute('href'), part);
    await page.goBack();
    await page.waitForURL(url => url.pathname === part);
    await page.locator('main').getByRole('heading', {name: title('part-A'), exact:true}).waitFor();
  });
});

test('AC-80/95: actual links traverse settings, dictionary and timeline', {timeout: 90000}, async () => {
  await withReader(async page => {
    await clickPath(page, root, title('world-A'));
    await clickPath(page, settings, '設定集');
    assert.equal(await page.locator('main a[href="' + settings + '/' + fixture.hiddenCategory + '"]').count(), 0);
    await clickPath(page, category, title('visible-category'));
    assert.equal(await page.locator('main a[href="' + category + '/' + fixture.unpublishedTip + '"]').count(), 0);
    await clickPath(page, tip, title('visible-setting'));

    await page.goto(base + root);
    await clickPath(page, dictionaries, '辞書');
    await clickPath(page, language, title('visible-language'));
    await clickPath(page, language + '/details', title('visible-language'));
    await page.goBack();
    await page.waitForURL(url => url.pathname === language);
    await clickPath(page, language + '/words/' + fixture.word, title('visible-word'));
    await page.goBack();
    await page.waitForURL(url => url.pathname === language);
    await page.locator('.dictionary-views').getByRole('link',{name:'文法',exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get('view')==='grammar');
    await clickPath(page, language + '/grammar/' + fixture.grammar, title('visible-grammar'));

    await page.goto(base + root);
    await clickPath(page, timeline);
    await page.locator('main .period-filter').getByRole('checkbox',{name:'すべての年代区分'}).uncheck();
    await page.locator('main .period-filter input[value="'+fixture.period+'"]').check();
    await clickPath(page, period, title('visible-period'));
    await page.goBack();
    await page.waitForURL(url => url.pathname === timeline);
    const eventLink=page.locator('main .timeline-comparison a[aria-haspopup="dialog"][href="'+event+'"]');
    await eventLink.click();
    const detail=page.getByRole('dialog',{name:title('visible-event'),exact:true});
    await detail.waitFor();
    assert.equal(new URL(page.url()).pathname,timeline);
    await page.keyboard.press('Escape');
    await detail.waitFor({state:'hidden'});
    await page.waitForFunction(href=>document.activeElement?.getAttribute('href')===href,event);
    const direct=await page.goto(base+event);
    assert.equal(direct.status(),200);
    await page.locator('main').getByRole('heading',{name:title('visible-event'),exact:true}).waitFor();
  });
});

test('AC-82/95: wrong ancestors, invisible items and retired paths return 404', {timeout: 90000}, async () => {
  await withReader(async page => {
    for (const path of [
      foreign + '/stories/' + fixture.volume,
      story + '/' + fixture.category + '/parts/' + fixture.part + '/chapters/' + fixture.chapter,
      settings + '/' + fixture.hiddenCategory + '/' + fixture.tip,
      dictionaries + '/' + fixture.languageB + '/words/' + fixture.word,
      foreign + '/timeline/periods/' + fixture.period + '/events/' + fixture.event,
      part + '/chapters/' + fixture.scheduled,
      category + '/' + fixture.unpublishedTip,
    ]) {
      const response=await page.goto(base + path);
      assert.equal(response.status(),404,path);
      await page.locator('main [role="alert"]').waitFor();
      assert.equal(await page.locator('main article').count(), 0, path);
      const body = await page.locator('main').innerText();
      for (const secret of ['published-body', 'unpublished-draft-body', 'private-content', 'visible-word', 'visible-event-body']) {
        assert.ok(!body.includes(title(secret)), path + ' rendered content outside its canonical scope');
      }
    }
    for (const legacy of ['/stories/','/tips/','/dictionaries/','/timeline/']) {
      const response=await page.goto(base + legacy + fixture.seriesA);
      assert.equal(response.status(),404,legacy);
    }
  });
});

/** Fresh isolated series; dispose by hiding the series, never alter the shared fixture. */
async function author(method,path,data){
  const response=await fetch(base+path,{method,headers:{Origin:base,'Content-Type':'application/json',Cookie:'eternalia_author='+fixture.authorToken},...(data===undefined?{}:{body:JSON.stringify(data)})});
  const body=await response.text();
  assert.ok(response.ok,method+' '+path+': '+response.status+' '+body);
  return JSON.parse(body);
}
async function create(kind,parentId,title,details={}){
  return (await author('POST','/api/admin/nodes',{kind,parentId,content:{title,body:'body:'+title,details}})).id;
}
async function revision(id){
  const n=(await author('GET','/api/admin/nodes')).find(n=>n.id===id);
  assert.ok(n,'missing author node '+id);
  return n.revision;
}
async function publish(id){
  await author('POST','/api/admin/nodes/'+id+'/publish',{expectedRevision:await revision(id)});
}
async function hide(id){
  await author('POST','/api/admin/nodes/'+id+'/visibility',{expectedRevision:await revision(id),isPublic:false,publicSince:null});
}

test('W09 N26/N32: missing reader routes return a localized page with a way home', async () => {
  const absent='/series/'+randomUUID();
  for(const path of [absent,absent+'/timeline',absent+'/settings',category+'/'+fixture.unpublishedTip,
      dictionaries+'/'+fixture.language+'/words/'+fixture.grammar,'/jump/'+fixture.unpublishedTip,'/unknown-page']) {
    const response=await fetch(base+path);
    assert.equal(response.status,404,path);
    assert.match(response.headers.get('cache-control')??'',/private, no-store/,path);
    const html=await response.text();
    assert.match(html,/<main[\s\S]*?role="alert"/,path);
    assert.ok(!html.includes(title('unpublished-tip')),path);
  }
  await withReader(async page=>{
    await page.context().addCookies([{name:'eternalia-ui-language',value:'en',url:base}]);
    const response=await page.goto(base+'/unknown-page');
    assert.equal(response.status(),404);
    await page.getByRole('heading',{name:'Page not found',exact:true}).waitFor({timeout:5000});
    await page.locator('main [role="alert"] a[href="/"]').click();
    await page.waitForURL(base+'/');
    await page.locator('main a[href="'+root+'"]').first().waitFor();
  });
});

test('AC-92/95: chapter links cross parts and volumes, omit unpublished chapters and support browser history', {timeout:120000},async()=>{
  const prefix=fixture.prefix+'-chapter-cross-'+randomUUID().slice(0,8);
  let series;
  const browser=await chromium.launch({headless:true});
  try{
    series=await create('series',null,prefix+'-series');
    const v1=await create('volume',series,prefix+'-volume-1');
    const v2=await create('volume',series,prefix+'-volume-2');
    const p1=await create('part',v1,prefix+'-part-1');
    const p2=await create('part',v1,prefix+'-part-2');
    const p3=await create('part',v2,prefix+'-part-3');
    const a=await create('chapter',p1,prefix+'-chapter-A');
    const hidden=await create('chapter',p1,prefix+'-chapter-hidden');
    const b=await create('chapter',p2,prefix+'-chapter-B');
    const c=await create('chapter',p3,prefix+'-chapter-C');
    for(const id of [series,v1,v2,p1,p2,p3,a,b,c])await publish(id);
    const root='/series/'+series+'/stories';
    const paths=[root+'/'+v1+'/parts/'+p1+'/chapters/'+a,root+'/'+v1+'/parts/'+p2+'/chapters/'+b,root+'/'+v2+'/parts/'+p3+'/chapters/'+c];
    const page=await browser.newPage({viewport:{width:390,height:844}});
    async function check(index){
      await page.locator('main').getByRole('heading',{name:prefix+'-chapter-'+['A','B','C'][index],exact:true}).waitFor();
      const nav=page.locator('.chapter-navigation');
      await nav.waitFor();
      const expected=[...(index>0?[paths[index-1]]:[]),paths[index].split('/chapters/')[0],...(index<2?[paths[index+1]]:[])];
      assert.deepEqual(await nav.locator('a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),expected);
      assert.equal(await nav.locator('.chapter-contents .bi-list-ul').count(),1);
      for(const [delta,dir,word] of [[-1,'previous','前'],[1,'next','次']]){
        if(index+delta<0||index+delta>2)continue;
        const name=prefix+'-chapter-'+['A','B','C'][index+delta],link=nav.locator('.chapter-'+dir);
        assert.equal((await link.innerText()).trim(),name);
        assert.equal(await link.getAttribute('aria-label'),word+'の章：'+name);
      }
      assert.equal(await page.locator('main a[href*="'+hidden+'"]').count(),0);
      // A-RD08: role positions and widths do not depend on missing neighbours.
      for(const width of [320,390,768,1280]){
        await page.setViewportSize({width,height:844});
        const layout=await nav.evaluate(el=>{
          const r=el.getBoundingClientRect(),gap=parseFloat(getComputedStyle(el).columnGap);
          return {width:r.width,gap,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
            links:[...el.querySelectorAll('a')].map(link=>{const l=link.getBoundingClientRect();return {href:link.getAttribute('href'),x:l.x-r.x,width:l.width,height:l.height};})};
        });
        assert.ok(layout.overflow<=2,'chapter overflow at '+width);
        const col=(layout.width-2*layout.gap)/3;
        const slots=[index>0?paths[index-1]:null,paths[index].split('/chapters/')[0],index<2?paths[index+1]:null];
        for(let slot=0;slot<3;slot++){
          if(!slots[slot]) continue;
          const link=layout.links.find(l=>l.href===slots[slot]);
          assert.ok(link && Math.abs(link.x-slot*(col+layout.gap))<=1 && Math.abs(link.width-col)<=1 && link.height>=48 && link.width>=44,
            'role '+slot+' at '+width+'px: '+JSON.stringify(layout));
        }
      }
      await page.setViewportSize({width:390,height:844});
    }
    await page.goto(base+paths[0]);await check(0);
    for(let i=1;i<3;i++){
      await page.locator('.chapter-navigation a[href="'+paths[i]+'"]').click();
      await page.waitForURL(url=>url.pathname===paths[i]);await check(i);
    }
    await page.goBack();await page.waitForURL(url=>url.pathname===paths[1]);await check(1);
    await page.goForward();await page.waitForURL(url=>url.pathname===paths[2]);await check(2);
    for(let i=1;i>=0;i--){
      await page.locator('.chapter-navigation a[href="'+paths[i]+'"]').click();
      await page.waitForURL(url=>url.pathname===paths[i]);await check(i);
    }
    const toc=paths[0].split('/chapters/')[0];
    await page.locator('.chapter-navigation a[href="'+toc+'"]').click();
    await page.waitForURL(url=>url.pathname===toc);
  }finally{
    if(series)try{await hide(series)}catch(error){console.error('fixture cleanup',error)}
    await browser.close();
  }
});

test('AC-31/55/95: search and related setting links reach canonical details and revoked targets disappear', {timeout:120000},async()=>{
  const prefix=fixture.prefix+'-related-click-'+randomUUID().slice(0,8);
  let series;
  const browser=await chromium.launch({headless:true});
  try{
    series=await create('series',null,prefix+'-series');
    const category=await create('category',series,prefix+'-category',{presets:'[]'});
    const target=await create('tip',category,prefix+'-target');
    const source=await create('tip',category,prefix+'-source',{relatedTipIds:JSON.stringify([target])});
    for(const id of [series,category,target,source])await publish(id);
    const root='/series/'+series+'/settings/'+category+'/';
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(base+'/search?series='+series);
    await page.locator('.search-filters input[type="search"]').fill(prefix+'-source');
    const search=page.locator('main .search-result a[href="'+root+source+'"]');
    await search.waitFor();
    await search.click();
    await page.waitForURL(url=>url.pathname===root+source);
    await page.locator('main').getByRole('heading',{name:prefix+'-source',exact:true}).waitFor();
    const related=page.locator('main article a').filter({hasText:prefix+'-target'});
    await related.waitFor();
    await related.click();
    await page.waitForURL(url=>url.pathname===root+target);
    await page.locator('main').getByRole('heading',{name:prefix+'-target',exact:true}).waitFor();
    await page.goBack();await page.waitForURL(url=>url.pathname===root+source);
    await page.locator('main').getByRole('heading',{name:prefix+'-source',exact:true}).waitFor();
    await hide(target);
    await page.reload();
    await page.locator('main').getByRole('heading',{name:prefix+'-source',exact:true}).waitFor();
    assert.equal(await page.locator('main article a').filter({hasText:prefix+'-target'}).count(),0);
    assert.ok(!(await page.locator('main').innerText()).includes(prefix+'-target'));
    await page.goto(base+root+target);
    await page.locator('main [role="alert"]').waitFor();
    assert.equal(await page.locator('main article').count(),0);
  }finally{
    if(series)try{await hide(series)}catch(error){console.error('fixture cleanup',error)}
    await browser.close();
  }
});
