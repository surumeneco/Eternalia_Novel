import assert from 'node:assert/strict';

// Wait for the client clock and fresh projection before selecting the direct
// parent. Server-rendered controls can be replaced during hydration.
export async function selectSiblings(page,parent){
  const retired=page.locator('main a[href$="/order"],main a[href*="/order/"]');
  await page.locator('.admin-node-grid[data-ready="true"]').or(retired).first().waitFor();
  assert.equal(await retired.count(),0);
  const select=page.locator('select[data-parent-filter]').last();
  if(parent&&await select.count())await select.selectOption(parent);
  assert.equal(await retired.count(),0);
}
// The API returns raw titles. The grid identifies repeated sibling names by
// their saved positions, even while a different order is being previewed.
export function expectedSiblings(nodes,kind,parent) {
  const siblings=nodes.filter(n=>n.kind===kind&&n.parentId===parent)
    .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
  const names=siblings.map(n=>n.draft.title);
  const labels=siblings.map(({draft:{title},order})=>
    names.indexOf(title)===names.lastIndexOf(title) ? title : title+' (#'+(order+1)+')');
  return {names,labels};
}
export const orderTitles=page=>page.locator('.admin-node-grid .record-name > :first-child, .tip-section-list .child-name');
export const orderApply=page=>page.locator('.grid-tools .action-primary');
export async function moveRow(page,label){
  await page.getByRole('button',{name:label}).click();
  await orderApply(page).waitFor();
}

export function gridPath(series,kind,parent){
  if(kind==='tipSection')return '/admin/series/'+series+'/settings/tips/'+parent+'/edit';
  if(kind==='series')return '/admin/series';
  const groups={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',
    category:'settings/categories',language:'dictionaries',
    grammar:'dictionaries/grammar',periodization:'timeline/periods',event:'timeline/events'};
  return '/admin/series/'+series+'/'+groups[kind];
}
