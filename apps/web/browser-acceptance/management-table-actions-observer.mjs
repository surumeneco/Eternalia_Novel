import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function observeManagementTableActions(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const root='/admin/series/'+f.seriesA;
  const browser=await chromium.launch({headless:true});
  const records=[],actions=[];
  const grid=[
    ['/admin/series',f.seriesA],
    ...[['stories/volumes',f.volume],['stories/parts',f.part],['stories/chapters',f.chapter],
      ['settings/categories',f.category],['settings/tips',f.tip],
      ['dictionaries',f.language],['dictionaries/words',f.word],['dictionaries/grammar',f.grammar],
      ['timeline/periods',f.period],['timeline/events',f.event]].map(([s,n])=>[root+'/'+s,n])
  ];
  const tables=[...grid.map(([p,id])=>[p,id,'.admin-grid-scroller','.admin-node-grid']),
    [root+'/publication',null,'.publication-table-scroller','.publication-list'],
    ...['/admin/masters/classifications',root+'/masters/tags'].map(p=>[p,null,'.master-table-wrap','.master-table'])];
  const settle=async p=>{await p.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));await p.waitForLoadState('networkidle');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
  const rgb=s=>s.match(/[\d.]+/g)?.slice(0,3).map(Number)??[];
  const light=s=>rgb(s).map(x=>{const n=x/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>{const [x,y]=[light(a),light(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
  try{
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:900},reducedMotion:'reduce'});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const res=await ctx.request.get(base+'/api/admin/nodes');assert.equal(res.status(),200);
    const nodes=await res.json(),byId=new Map(nodes.map(n=>[n.id,n]));
    const page=await ctx.newPage();
    async function goto(path){const r=await page.goto(base+path,{waitUntil:'domcontentloaded'});assert.equal(r.status(),200,path);}
    async function recordAction(locator,label){
      await locator.waitFor();
      const r=await locator.evaluate(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();
        return {height:r.height,width:r.width,padding:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft],
          radius:s.borderRadius,line:s.lineHeight,weight:s.fontWeight,bg:s.backgroundColor,border:s.borderTopColor,fg:s.color,
          href:e.getAttribute('href'),primary:e.classList.contains('action-primary'),name:e.getAttribute('aria-label')||e.textContent.trim(),icon:e.classList.contains('action-icon')};});
      actions.push({label,...r});return r;
    }
    for(const width of [1280,320]){
      await page.setViewportSize({width,height:900});
      for(const [path,id,scrollSel,tableSel] of tables){
        await goto(path);
        const wrap=page.locator('main '+scrollSel).first(), table=page.locator('main '+tableSel).first();
        if (tableSel === '.master-table') { await settle(page); await page.getByRole('button',{name:/新規入力$/}).click(); }
        await table.locator('tbody tr').first().waitFor();await settle(page);
        if(id)await table.locator('tbody th[scope="row"]').filter({hasText:byId.get(id).draft.title}).first().waitFor();
        const v=await wrap.evaluate(el=>{
          const table=el.querySelector('table'),head=table.querySelector('thead th'),cell=table.querySelector('tbody td')??table.querySelector('tbody th');
          const h=getComputedStyle(head),c=getComputedStyle(cell),w=getComputedStyle(el);
          const widths=[...table.querySelectorAll('thead th')].map(x=>({text:x.textContent.trim(),scope:x.scope}));
          const row=table.querySelector('tbody tr');
          const labels=[...row.querySelectorAll('td')].map((td,i)=>{
            if(!td.classList.contains('grid-publication'))return td.dataset.label;
            const label=widths[i+1]?.text;
            return label&&!td.hasAttribute('data-label')&&td.getAttribute('aria-label')?.startsWith(label+' ')?label:null;
          });
          const stacked=getComputedStyle(row).display==='grid' &&
            labels.length===widths.length-1 && labels.every((label,i)=>label && label===widths[i+1].text)
            && cell.getBoundingClientRect().top>=row.querySelector('th').getBoundingClientRect().bottom-1;
          const publication=table.matches('.publication-list') && getComputedStyle(row).display==='grid';
          const publicationFit=publication && ['.publication-summary','.publication-actions','.publication-date',
            '.publication-own[aria-label]:not([data-label])','.publication-effective-status[aria-label]:not([data-label])'].every(selector=>{
              const part=row.querySelector(selector)?.getBoundingClientRect(),box=el.getBoundingClientRect();
              return part && part.width>0 && part.height>0 && part.left>=box.left-1 && part.right<=box.right+1;
            });
          return {stacked,publication,publicationFit,header:[h.paddingTop,h.paddingRight,h.paddingBottom,h.paddingLeft,h.borderBottomWidth,h.borderBottomColor,h.backgroundColor,h.textAlign,h.fontWeight],
            cell:[c.paddingTop,c.paddingRight,c.paddingBottom,c.paddingLeft,c.verticalAlign,c.textAlign,c.borderBottomWidth,c.borderBottomColor],
            headerBorder:h.borderBottomColor,headerBackground:h.backgroundColor,headerText:h.color,headers:widths,
            region:el.getAttribute('role')==='region'&&!!el.getAttribute('aria-label')&&el.tabIndex===0,
            confined:el.getBoundingClientRect().width<=el.parentElement.clientWidth+1&&w.overflowX==='auto',
            canScroll:el.scrollWidth>el.clientWidth+1,viewport:document.documentElement.clientWidth,pageWidth:document.documentElement.scrollWidth};
        });
        let keyboard=true,focus=true;
        if(v.canScroll){
          await wrap.evaluate(e=>{e.scrollLeft=0;e.focus()});
          focus=await wrap.evaluate(e=>document.activeElement===e);
          await page.keyboard.press('ArrowRight');
          keyboard=await wrap.evaluate(e=>e.scrollLeft>0);
          if(!keyboard){try{await page.waitForFunction(sel=>document.querySelector(sel)?.scrollLeft>0,scrollSel,{timeout:1500});keyboard=true}catch{}}
        }
        records.push({path,width,flow:tableSel==='.master-table'&&width===320,compact:tableSel==='.admin-node-grid'&&v.stacked,...v,keyboard,focus});
      }
    }
    // Both rails can leave too little space for a table even at tablet widths.
    const narrow=await browser.newContext({locale:'ja-JP',viewport:{width:800,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
    let partialFocusVisible=false;
    try{
      await narrow.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
      const p=await narrow.newPage();
      const response=await p.goto(base+root+'/stories/chapters');
      assert.equal(response.status(),200);
      await settle(p);
      const wrap=p.locator('main .admin-grid-scroller');
      const link=wrap.locator('tbody a[href$="/edit"]').first();
      await link.waitFor();
      await wrap.focus();
      const initial=await link.evaluate(a=>{
        const s=a.closest('.admin-grid-scroller');
        const r=a.getBoundingClientRect(),w=s.getBoundingClientRect();
        s.scrollLeft=s.scrollWidth;
        const target=a.getBoundingClientRect();
        return {left:target.left,right:target.right,edge:w.right,scroll:s.scrollLeft};
      });
      assert.ok(initial.scroll===0 && initial.right<=initial.edge+1,JSON.stringify(initial));
      await p.keyboard.press('Tab');
      const focused=await link.evaluate(a=>{
        const r=a.getBoundingClientRect(),s=a.closest('.admin-grid-scroller').getBoundingClientRect();
        return {active:a===document.activeElement,focusVisible:a.matches(':focus-visible'),
          left:r.left,right:r.right,start:s.left,end:s.right};
      });
      partialFocusVisible=focused.active&&focused.focusVisible&&focused.left>=focused.start-1&&focused.right<=focused.end+1;
      console.log('pinned edit focus',JSON.stringify({initial,focused,partialFocusVisible}));
    }finally{await narrow.close();}
    await page.setViewportSize({width:1280,height:900});
    await goto('/admin/series');await settle(page);
    const gridAdd=await recordAction(page.locator('main .grid-create a[href="/admin/series/create"]'),'grid-create');
    await goto('/series');await settle(page);
    const readerAdd=await recordAction(page.locator('main .author-create-link[href="/admin/series/create"]'),'reader-create');
    await goto('/series/'+f.seriesA+'/settings/'+f.category+'/'+f.tip);await settle(page);
    const readerEdit=await recordAction(page.locator('main .author-edit-link'),'reader-edit');
    await goto(root+'/memos');await settle(page);
    const memoNew=await recordAction(page.locator('main .memo-sidebar button:has(.bi-plus-square)'),'memo-create');
    await goto('/admin/masters/classifications');await settle(page);
    await page.getByRole('button',{name:/新規入力$/}).click();
    const master=page.locator('main .master-table');
    const create=master.locator('tbody tr').first(), add=create.getByRole('button',{name:'保存',exact:true});
    const emptyDisabled=await add.isDisabled();
    const kind=create.locator('input').first(),name=create.locator('input').nth(1);
    await kind.fill('sample-kind');await name.fill('sample-name');await add.waitFor();
    await page.waitForFunction(()=>!document.querySelector('.master-table tbody tr .action-primary')?.disabled);
    const held=await name.inputValue()==='sample-name';
    const masterAdd=await recordAction(add,'master-create');
    await kind.fill('');await name.fill('');
    await goto(root+'/publication');await settle(page);
    const all=page.locator('.batch-toolbar input[type="checkbox"]');
    const boxes=page.locator('.publication-list tbody input[type="checkbox"]');
    assert.ok(await boxes.count()>1,'publication fixture must contain multiple rows');
    await boxes.first().check();
    await page.waitForFunction(()=>document.querySelector('.batch-toolbar input[type="checkbox"]')?.indeterminate===true);
    const partial=await all.evaluate(e=>e.indeterminate&&!e.checked);
    await boxes.first().uncheck();
    const cleared=await all.evaluate(e=>!e.indeterminate&&!e.checked);
    const shapes=new Set(records.filter(r=>!r.compact&&!r.flow&&!r.publication).map(r=>JSON.stringify([r.header,r.cell])));
    const publication=records.filter(r=>r.publication);
    const publicationShapes=new Set(publication.map(r=>JSON.stringify([r.header,r.cell])));
    const compact=records.filter(r=>r.compact);
    const compactShapes=new Set(compact.map(r=>JSON.stringify([r.header,r.cell])));
    const buttonShape=x=>JSON.stringify([x.radius,x.line]);
    const adds=[gridAdd,readerAdd,memoNew,masterAdd];
    const result={
      '出力.表の外観統一':shapes.size===1&&publicationShapes.size===1&&compactShapes.size===1&&compact.filter(r=>r.width===320).length===grid.length&&records.every(r=>r.header[4]==='2px'&&contrast(r.headerBorder,r.headerBackground)>=3&&contrast(r.headerText,r.headerBackground)>=4.5&&r.headers.every(h=>h.scope==='col')),
      '出力.表内スクロールと操作':partialFocusVisible&&records.every(r=>r.region&&r.confined&&r.keyboard&&r.focus&&!r.canScroll)&&publication.every(r=>r.publicationFit&&!r.canScroll)&&records.filter(r=>r.width===320).every(r=>r.compact?r.stacked&&!r.canScroll:(r.flow||r.publication)&&!r.canScroll),
      '出力.追加操作面統一':adds.every(a=>a.height>=44&&a.width>=44&&a.primary&&(!a.icon||a.width===a.height))&&new Set(adds.map(buttonShape)).size===1,
      '出力.操作階層と状態':gridAdd.bg!==readerEdit.bg&&gridAdd.weight!==readerEdit.weight&&!readerEdit.primary&&readerEdit.height>=44&&emptyDisabled&&adds.every(a=>a.name.length>0),
      '出力.対象と入力維持':gridAdd.href==='/admin/series/create'&&readerAdd.href===gridAdd.href&&readerEdit.href===root+'/settings/tips/'+f.tip+'/edit'&&held&&partial&&cleared
    };
    console.log('management table evidence',JSON.stringify({records,actions,shapes:[...shapes],emptyDisabled,held,partial,cleared}));
    console.log('management table observed',JSON.stringify(result));return result;
  }finally{await browser.close()}
}
