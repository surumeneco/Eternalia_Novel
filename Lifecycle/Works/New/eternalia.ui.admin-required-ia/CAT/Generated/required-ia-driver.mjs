import { readFile, appendFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
const yes=x=>x?'適合':'不適合';
async function fixture(){if(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB!=='1'||process.env.NODE_ENV==='production'||!/^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.HTTP_BASE_URL??''))throw Error('Disposable fixture required');return JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'))}
async function ready(page){await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__))}
export function createDriver(){return{async prepare(){},async observeState(){return{}},async trigger(name,input){
if(name!=='管理一覧閲覧'||input['入力.操作']!=='正規管理一覧')throw Error('Unexpected input');
const f=await fixture(),base=process.env.HTTP_BASE_URL,p=f.prefix+'-grid-'+randomUUID().slice(0,8);
const browser=await chromium.launch({headless:true});
try{
const ctx=await browser.newContext();await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);const page=await ctx.newPage();
async function add(kind,parentId,title){const r=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title,body:'',details:{}}}});if(r.status()!==201)throw Error('Fixture create '+r.status()+' '+await r.text());return(await r.json()).id}
const lang=await add('language',f.seriesA,p+'-language'),word=await add('word',lang,p+'-word');
// Multiple real parent contexts are necessary to observe non-redundant chapter columns.
const volume=await add('volume',f.seriesA,p+'-volume'),part=await add('part',volume,p+'-part'),otherChapter=await add('chapter',part,p+'-chapter');
const root='/admin/series/'+f.seriesA;
async function grid(path){const response=await page.goto(base+root+'/'+path);if(response?.status()!==200)throw Error('Grid '+path+' '+response?.status());await ready(page);await page.locator('main .admin-node-grid').waitFor();return page.locator('main .admin-node-grid')}
const edit=(g,group,id)=>g.locator('a[href="'+root+'/'+group+'/'+id+'/edit"]');
const chapterGrid=await grid('stories/chapters');
const row=chapterGrid.locator('tbody tr').filter({has:edit(chapterGrid,'stories/chapters',f.chapter)});
const otherRow=chapterGrid.locator('tbody tr').filter({has:edit(chapterGrid,'stories/chapters',otherChapter)});
await row.waitFor();await otherRow.waitFor();
const headers=await chapterGrid.locator('thead th').allTextContents();
const volumeIndex=headers.indexOf('編'),partIndex=headers.indexOf('部');
const cells=async r=>r.locator('th,td').allTextContents();
const rowCells=await cells(row),otherCells=await cells(otherRow);
const chapter=volumeIndex>=0&&partIndex>=0&&rowCells[volumeIndex]===f.prefix+'-book-A'&&rowCells[partIndex]===f.prefix+'-part-A'&&otherCells[volumeIndex]===p+'-volume'&&otherCells[partIndex]===p+'-part';
const order=headers.includes('表示順');
const volumeGrid=await grid('stories/volumes');
const noSeries=!(await volumeGrid.locator('thead th').allTextContents()).includes('シリーズ')&&!(await volumeGrid.locator('tbody').innerText()).includes(f.prefix+'-world-A');
const words=await grid('dictionaries/words'),filter=page.locator('[data-parent-filter="language"]');
await edit(words,'dictionaries/words',word).waitFor();await edit(words,'dictionaries/words',f.word).waitFor();
await filter.selectOption(lang);
await edit(words,'dictionaries/words',f.word).waitFor({state:'detached',timeout:10000});
const scoped=await filter.inputValue()===lang&&await words.locator('tbody tr').count()===1&&await edit(words,'dictionaries/words',word).count()===1&&await edit(words,'dictionaries/words',f.word).count()===0;
const output={'出力.章の編部':yes(chapter),'出力.表示順':yes(order),'出力.シリーズ非重複':yes(noSeries),'出力.言語限定':yes(scoped)};
console.log('Actual observed output',JSON.stringify(output));
if(process.env.CAT_IA_OBSERVATIONS)await appendFile(process.env.CAT_IA_OBSERVATIONS,JSON.stringify({work:"admin",output})+'\n');
return output;
}finally{await browser.close()}
}}}
