import assert from 'node:assert/strict';
// Resolve a test-created ID against the real author collection, and construct
// the expected canonical URL independently of the product route builder.
export async function adminEditorUrl(page, base, id) {
  const response=await page.context().request.get(base+'/api/admin/nodes');
  assert.equal(response.status(),200);
  const nodes=new Map((await response.json()).map(n=>[n.id,n]));
  const node=nodes.get(id);assert.ok(node,'missing test node '+id);
  const groups={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',category:'settings/categories',tip:'settings/tips',language:'dictionaries/languages',word:'dictionaries/words',grammar:'dictionaries/grammar',periodization:'timeline/periods',event:'timeline/events'};
  let parent=node;const seen=new Set();
  while(parent.kind!=='series'){
    assert.ok(!seen.has(parent.id),'cyclic test ancestry');seen.add(parent.id);
    parent=nodes.get(parent.parentId);assert.ok(parent,'missing test ancestry');
  }
  if(node.kind==='tipSection')return base+'/admin/series/'+parent.id+'/settings/tips/'+node.parentId+'/edit?section='+id;
  return base+'/admin/series/'+parent.id+(node.kind==='series'?'':'/'+groups[node.kind]+'/'+id)+'/edit';
}
