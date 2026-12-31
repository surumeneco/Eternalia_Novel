import test from 'node:test';
import assert from 'node:assert/strict';
import { adminCreatePath,adminEditPath,adminGridPath } from '../app/utils/admin-node-route.ts';
import { canonicalCreateAdmission } from '../app/utils/canonical-create-admission.ts';

test('canonical author route projection covers every material kind',()=>{
  const paths={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',
    category:'settings/categories',tip:'settings/tips',
    language:'dictionaries/languages',word:'dictionaries/words',grammar:'dictionaries/grammar',
    periodization:'timeline/periods',event:'timeline/events'};
  assert.equal(adminCreatePath(null,'series',null),'/admin/series/create');
  assert.equal(adminEditPath('s','series','s'),'/admin/series/s/edit');
  for(const [kind,group] of Object.entries(paths)){
    assert.equal(adminGridPath('s',kind),'/admin/series/s/'+(kind==='language'?'dictionaries':group));
    assert.equal(adminEditPath('s',kind,'id'),'/admin/series/s/'+group+'/id/edit');
    assert.equal(adminCreatePath('s',kind,'parent'),'/admin/series/s/create/'+kind+'/parent');
    assert.throws(()=>adminCreatePath('s',kind,null));
  }
});
test('setting sections have only an address inside their parent editor',()=>{
  assert.equal(adminEditPath('s','tipSection','child?','a/b'),'/admin/series/s/settings/tips/a%2Fb/edit?section=child%3F');
  assert.throws(()=>adminEditPath('s','tipSection','child'));
  assert.throws(()=>adminGridPath('s','tipSection'));
  assert.throws(()=>adminCreatePath('s','tipSection','parent'));
});
test('bounded canonical creation admission has no authorization or parent bypass',()=>{
  for(const author of [false,true])for(const scope of ['root','child'])
    for(const parent of ['none','same','invalid'])for(const matches of [false,true]){
      const expected=author===true&&matches===true&&((scope==='root'&&parent==='none')||(scope==='child'&&parent==='same'));
      assert.equal(canonicalCreateAdmission(author,scope,parent,matches),expected,JSON.stringify({author,scope,parent,matches}));
    }
});
