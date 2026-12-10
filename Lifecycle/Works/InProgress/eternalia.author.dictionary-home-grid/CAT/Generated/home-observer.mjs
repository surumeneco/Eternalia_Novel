/** Observe the current authenticated Nuxt dictionary home against an isolated real DB. */
import {isDeepStrictEqual} from 'node:util';
import {randomUUID} from 'node:crypto';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeHome(){
 const {base,browser,author,create,request,ready}=await openFixture();
 const mark='dictionary-home-'+randomUUID();
 try{
  const series=await create('series',null,mark+'-own'),other=await create('series',null,mark+'-foreign');
  const first=await create('language',series,'Z-'+mark,'',{usagePeriod:'Ancient era'});
  const second=await create('language',series,'A-'+mark);
  const foreign=await create('language',other,'Foreign-'+mark);
  const snapshot=async()=> (await request('GET','/api/admin/nodes')).sort((a,b)=>a.id.localeCompare(b.id));
  const before=await snapshot();
  const own=before.filter(n=>n.kind==='language'&&n.parentId===series).sort((a,b)=>a.order-b.order);
  if(own.length!==2||own[0].id!==first||own[1].id!==second||own[0].order>=own[1].order)throw Error('fixture manual order invalid');
  const page=await author.newPage();await page.setViewportSize({width:390,height:844});
  const root='/admin/series/'+series,home=root+'/dictionaries',writes=[],errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+u.pathname)});
  await page.goto(base+home);await ready(page);
  const table=page.locator('main .admin-node-grid');
  const row=id=>table.locator('tbody tr').filter({has:page.locator('a[href="'+home+'/languages/'+id+'/edit"]')});
  await row(first).waitFor();await row(second).waitFor();
  const rows=await table.locator('tbody th[scope="row"]').allTextContents();
  const headers=await table.locator('thead th').allTextContents(),i=headers.indexOf('使用時期');
  const values=async id=>row(id).locator('th,td').allTextContents();
  const period=i>=0&&(await values(first))[i]==='Ancient era'&&(await values(second))[i]==='未設定';
  const hrefs=await page.locator('main a').evaluateAll(a=>a.map(e=>e.getAttribute('href')));
  const links=[root+'/create/language/'+series,home+'/languages/'+first+'/edit',home+'/languages/'+second+'/edit',home+'/words',home+'/grammar'].every(h=>hrefs.includes(h))&&!hrefs.includes(home+'/languages');
  const result={'出力.言語一覧適合':isDeepStrictEqual(rows,['Z-'+mark,'A-'+mark])&&await row(foreign).count()===0&&await page.locator('main select[data-parent-filter]').count()===0,'出力.使用時期適合':period,'出力.正規導線適合':links&&new URL(page.url()).pathname===home,'出力.書込みなし':writes.length===0&&isDeepStrictEqual(await snapshot(),before)};
  if(errors.length)throw Error(JSON.stringify(errors));
  console.log('dictionary-home actual',JSON.stringify({result,rows,headers,hrefs,writes}));
  return result;
 }finally{await browser.close();}
}
