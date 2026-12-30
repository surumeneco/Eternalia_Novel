import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import pg from 'pg';

const paths={series:'',volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',category:'settings/categories',tip:'settings/tips',tipSection:'settings/sections',language:'dictionaries',word:'dictionaries/words',grammar:'dictionaries/grammar',periodization:'timeline/periods',event:'timeline/events'};
export async function observeGridFilters(filter){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  const db=new pg.Client({connectionString:process.env.DATABASE_URL});
  await db.connect();
  try{
    const ctx=await browser.newContext({locale:'ja-JP',timezoneId:'America/Los_Angeles'});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const post=async(path,data,status=200)=>{const r=await ctx.request.post(base+path,{headers:{Origin:base},data});assert.equal(r.status(),status,await r.text());return r.json();};
    const prefix='filter-'+randomUUID();
    const ids={},names={},noise={};
    const add=async(kind,parent,suffix,details={})=>(await post('/api/admin/nodes',{kind,parentId:parent,content:{title:prefix+'-'+kind+'-'+suffix,body:'',details}},201)).id;
    const parentKind={series:null,volume:'series',part:'volume',chapter:'part',category:'series',tip:'category',tipSection:'tip',language:'series',word:'language',grammar:'language',periodization:'series',event:'periodization'};
    for(const kind of Object.keys(paths)){
      const parent=parentKind[kind]===null?null:ids[parentKind[kind]];
      const details=kind==='category'?{presets:'[]'}:kind==='periodization'?{relativeYears:'0'}:kind==='event'?{year:'3'}:{};
      ids[kind]=await add(kind,parent,'target',details);names[kind]=prefix+'-'+kind+'-target';
      noise[kind]=await add(kind,parent,'noise',details);
    }
    const legacy=await add('chapter',ids.part,'legacy');
    await add('volume',noise.series,'foreign');
    const baseline=await (await ctx.request.get(base+'/api/admin/nodes')).json();
    const initial=baseline.find(n=>n.id===ids.chapter);
    const stamp=Date.UTC(2026,0,2,3,4,5), before=stamp-1000, after=stamp+1000;
    const known=Number.isSafeInteger(initial.createdAt)&&initial.createdAt===initial.draftUpdatedAt;
    const publish=async id=>post('/api/admin/nodes/'+id+'/publish',{expectedRevision:1});
    for(const id of [ids.series,ids.volume,ids.part,ids.chapter,noise.chapter,legacy])await publish(id);
    const persisted=await (await ctx.request.get(base+'/api/admin/nodes')).json();
    const retained=known&&persisted.find(n=>n.id===ids.chapter).createdAt===initial.createdAt;
    const schema=await db.query("SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='content_nodes' AND column_name='created_at'");
    for(const [id,value] of [[ids.chapter,stamp],[noise.chapter,before],[legacy,after]]){
      await db.query('UPDATE content_nodes SET draft_updated_at=$2, public_since=$2 WHERE id=$1',[id,new Date(value)]);
      await db.query('UPDATE published_snapshots SET published_at=$2 WHERE node_id=$1',[id,new Date(value)]);
      if(schema.rowCount)await db.query('UPDATE content_nodes SET created_at=$2 WHERE id=$1',[id,id===legacy?null:new Date(value)]);
    }
    const snapshot=await (await ctx.request.get(base+'/api/admin/nodes')).json();
    const projected=await (await ctx.request.get(base+'/api/admin/grid/chapter?seriesId='+ids.series)).json();
    const creationProjection=schema.rowCount===1&&projected.find(n=>n.id===legacy)?.createdAt===null&&projected.find(n=>n.id===ids.chapter)?.createdAt===stamp;
    const page=await ctx.newPage();
    const rowNames=()=>page.locator('main .admin-node-grid tbody th[scope=row]').allTextContents();
    const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    let nameCount=0,clearCount=0,scope=true;
    for(const [kind,path] of Object.entries(paths)){
      if (filter) break;
      const url=kind==='series'?'/admin/series':'/admin/series/'+ids.series+'/'+path;
      const grid=base+'/api/admin/grid/'+kind+(kind==='series'?'':'?seriesId='+ids.series);
      const [res]=await Promise.all([page.waitForResponse(r=>r.url()===grid&&r.status()===200),page.goto(base+url)]);await res.finished();
      await page.locator('main .admin-node-grid tbody th[scope=row]').filter({hasText:names[kind]}).waitFor();await settle();
      const search=page.locator('main .grid-filters input[type=search]');
      if(await search.count()!==1)continue;
      await search.fill(names[kind].toUpperCase());await settle();
      if((await rowNames()).join('')===names[kind])nameCount++;
      await search.fill(prefix+'-nonexistent');await settle();
      const empty=(await rowNames()).length===0;
      const clear=page.locator('main button').filter({hasText:/条件.*解除/});
      if(empty&&await clear.count()===1){await clear.click();await settle();if((await rowNames()).includes(names[kind]))clearCount++;}
      if(kind!=='series')scope&&=!(await rowNames()).some(n=>n===prefix+'-volume-foreign');
    }
    const chapterUrl=base+'/admin/series/'+ids.series+'/'+paths.chapter;
    const [res]=await Promise.all([page.waitForResponse(r=>r.url()===base+'/api/admin/grid/chapter?seriesId='+ids.series&&r.status()===200),page.goto(chapterUrl)]);await res.finished();
    await page.locator('main .admin-node-grid tbody th[scope=row]').filter({hasText:names.chapter}).waitFor();await settle();
    const field=page.locator('[data-grid-date-field]');let dateCount=0,invalid=false,oneSided=false,combined=false;
    if(await field.count()===1){
      await page.locator('details.advanced-filters summary').click();
      const from=page.locator('[data-grid-range-start]'),through=page.locator('[data-grid-range-end]');
      const boundary='2026-01-02T12:04:05',noiseName=prefix+'-chapter-noise',legacyName=prefix+'-chapter-legacy';
      if (filter) {
        const search = page.locator('main .grid-filters input[type=search]');
        const term = { なし:'', 対象:names.chapter.toUpperCase(), 先行:noiseName, 該当なし:prefix+'-absent' }[filter['入力.名称']];
        const range = filter['入力.期間'];
        assert.notEqual(term, undefined);
        assert.ok(['なし','終了のみ','開始のみ','同時刻','逆転'].includes(range));
        await field.selectOption('created');
        await search.fill(term);
        if (range !== 'なし' && range !== '終了のみ') await from.fill(boundary);
        if (range !== 'なし' && range !== '開始のみ')
          await through.fill(range === '逆転' ? '2026-01-02T12:04:04' : boundary);
        await settle();
        if (filter['入力.操作'] === '解除') {
          // Always start from an empty result, even for an unbounded selection.
          await search.fill(prefix+'-absent');
          await settle();
          assert.deepEqual(await rowNames(), []);
          await page.locator('main button').filter({hasText:/条件.*解除/}).click();
          await settle();
          assert.equal(await search.inputValue(), '');
          assert.equal(await field.inputValue(), '');
          assert.equal(await from.count(), 0);
          assert.equal(await through.count(), 0);
          await field.selectOption('created');
          assert.equal(await from.inputValue(), '');
          assert.equal(await through.inputValue(), '');
          await field.selectOption('');
          await settle();
        }
        const rows = await rowNames();
        assert.equal(rows.length, new Set(rows).size);
        assert.ok(rows.every(name => [names.chapter, noiseName, legacyName].includes(name)));
        return {
          '出力.対象行': rows.includes(names.chapter),
          '出力.先行行': rows.includes(noiseName),
          '出力.旧行': rows.includes(legacyName),
          '出力.範囲エラー': await page.locator('[data-grid-range-error]').isVisible(),
        };
      }
      const matches=async expected=>JSON.stringify((await rowNames()).sort())===JSON.stringify(expected.slice().sort());
      oneSided=true;
      for(const key of ['created','draft','published','start']){
        await field.selectOption(key);await from.fill(boundary);await through.fill(boundary);await settle();
        if(await matches([names.chapter]))dateCount++;
        // Both inclusive one-sided ranges must exclude missing timestamps,
        // and retain the row exactly at the supplied boundary.
        await from.fill('');await settle();
        const endOnly=await matches([names.chapter,noiseName]);
        await through.fill('');await from.fill(boundary);await settle();
        const startOnly=await matches(key==='created'?[names.chapter]:[names.chapter,legacyName]);
        await from.fill('');await settle();
        const noRange=await matches([names.chapter,noiseName,legacyName]);
        oneSided&&=endOnly&&startOnly&&noRange;
        console.log('admin grid one-sided range',JSON.stringify({key,endOnly,startOnly,noRange}));
      }
      await field.selectOption('created');await from.fill(boundary);await settle();
      const search=page.locator('main .grid-filters input[type=search]');
      await search.fill(names.chapter);await settle();const included=await matches([names.chapter]);
      await search.fill(noiseName);await settle();const excluded=await matches([]);
      combined=included&&excluded;
      // Invalid dates must not discard the still-valid name constraint.
      await through.fill('2026-01-02T12:04:04');await settle();
      invalid=await page.locator('[data-grid-range-error]').isVisible()&&await matches([noiseName]);
    }
    const end=await (await ctx.request.get(base+'/api/admin/nodes')).json();
    assert.deepEqual(end,snapshot);
    const anon=await browser.newContext();const denied=await anon.request.get(base+'/api/admin/grid/chapter?seriesId='+ids.series);scope&&=denied.status()===401;
    const result={'出力.名称検索画面数':nameCount,'出力.解除画面数':clearCount,'出力.日時種類数':dateCount,'出力.作成時刻維持':retained,'出力.旧記録と投影':creationProjection,'出力.片側範囲':oneSided,'出力.条件併用':combined,'出力.逆転範囲':invalid,'出力.作者境界とデータ保持':scope};
    console.log('admin grid filters observed',JSON.stringify(result));return result;
  }finally{await db.end();await browser.close();}
}
