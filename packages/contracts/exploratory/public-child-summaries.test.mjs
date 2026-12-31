import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as domain from '../dist/index.js';
const {newLibrary,createNode,publishNode,setVisibility,editNode,publicTree,toReader}=domain;
function fixture(){
  let db=newLibrary();
  const content=title=>({title,body:'',details:{}});
  const make=(id,kind,parentId,pub,start=pub)=>{db=createNode(db,{id,kind,parentId,content:content(id),now:1});if(pub!==null){db=publishNode(db,id,1,pub);if(start!==pub)db=setVisibility(db,id,2,true,start,pub+1);}return id;};
  const ids=Object.fromEntries(['series','volume','part','other-part','chapter-public','chapter-update','chapter-tie','chapter-sole','hidden-part','hidden-chapter','scheduled','category','tip-a','tip-b','tip-draft','tip-hidden','section','empty-category','language','word-public','word-update','grammar','series-b','volume-b','part-b','chapter-b'].map((n,i)=>[n,'10000000-0000-4000-8000-'+String(i+1).padStart(12,'0')]));
  const add=(name,kind,parent,pub,start=pub)=>make(ids[name],kind,parent?ids[parent]:null,pub,start);
  add('series','series',null,10);add('volume','volume','series',10);add('part','part','volume',10);add('other-part','part','volume',10);
  add('chapter-public','chapter','part',100,300);add('chapter-update','chapter','part',200,100);add('chapter-tie','chapter','part',200,300);add('chapter-sole','chapter','other-part',400,100);
  add('hidden-part','part','volume',10);add('hidden-chapter','chapter','hidden-part',900,900);db=setVisibility(db,ids['hidden-part'],2,false,null,901);
  add('scheduled','chapter','part',900,1200);
  add('category','category','series',10);add('tip-a','tip','category',100,300);add('tip-b','tip','category',200,100);add('tip-draft','tip','category',null);add('tip-hidden','tip','category',900);db=setVisibility(db,ids['tip-hidden'],2,false,null,901);add('section','tipSection','tip-b',900);add('empty-category','category','series',10);
  add('language','language','series',10);add('word-public','word','language',100,300);add('word-update','word','language',200,100);add('grammar','grammar','language',900);
  add('series-b','series',null,10);add('volume-b','volume','series-b',10);add('part-b','part','volume-b',10);add('chapter-b','chapter','part-b',900);
  db=editNode(db,ids['chapter-public'],3,content('SECRET-DRAFT'),999);
  return {db,ids};
}
test('PB-19: public tree exposes only public start and public snapshot dates, excluding unavailable descendants',()=>{
 const {db,ids}=fixture(),tree=publicTree(db,ids.series,1000),by=new Map(tree.map(n=>[n.id,n]));
 assert.equal(by.get(ids['chapter-public']).publicSince,300);
 assert.equal(by.get(ids['chapter-public']).publishedAt,100);
 assert.equal(toReader(db,ids['chapter-public'],1000).publicSince,300);
 assert.equal(by.get(ids['chapter-public']).content.title,ids['chapter-public']);
 for(const name of ['hidden-part','hidden-chapter','scheduled','tip-draft','tip-hidden','chapter-b'])assert.equal(by.has(ids[name]),false,name);
 assert.ok(tree.every(n=>!('draft' in n)&&!('revision' in n)&&!('updatedAt' in n)));
});
test('PB-19: independent maxima, stable ties, visible counts, empty groups and complete chapter ancestry',()=>{
 const {db,ids}=fixture(),tree=publicTree(db,ids.series,1000),before=JSON.stringify(tree);
 assert.equal(typeof domain.publicChildSummaries,'function');
 const summary=domain.publicChildSummaries(tree),actual=name=>{const x=summary.get(ids[name]);return [x.count,x.latestPublication?.id??null,x.latestUpdate?.id??null]};
 assert.deepEqual(actual('volume'),[4,ids['chapter-public'],ids['chapter-sole']]);
 assert.deepEqual(actual('part'),[3,ids['chapter-public'],ids['chapter-update']]);
 assert.deepEqual(actual('other-part'),[1,ids['chapter-sole'],ids['chapter-sole']]);
 assert.deepEqual(actual('category'),[2,ids['tip-a'],ids['tip-b']]);
 assert.deepEqual(actual('empty-category'),[0,null,null]);
 assert.deepEqual(actual('language'),[2,ids['word-public'],ids['word-update']]);
 assert.equal(JSON.stringify(tree),before);
 // The tie is by stable ID, independent of projected list order.
 const reversed=domain.publicChildSummaries([...tree].reverse());
 for(const name of ['volume','part','other-part','category','empty-category','language'])assert.deepEqual(reversed.get(ids[name]),summary.get(ids[name]));
});

test('PB-19: the author scope counts drafts but neither draft edits nor private children can set either public maximum',()=>{
  const {db,ids}=fixture(),tree=publicTree(db,ids.series,1000);
  const expanded=tree.slice();
  for(const [kind,parent,source,latest] of [
    ['chapter','part','chapter-public','chapter-update'],
    ['tip','category','tip-a','tip-b'],
    ['word','language','word-public','word-update'],
  ]){
    const seed=tree.find(n=>n.id===ids[source]);
    expanded.push({...seed,id:'draft-'+kind,authorStatus:'unpublished',publicSince:990,publishedAt:990},
      {...seed,id:'private-'+kind,authorStatus:'private',publicSince:null,publishedAt:999});
    const rows=domain.publicChildSummaries(expanded);
    const summary=rows.get(ids[parent]);
    assert.equal(summary.count,kind==='chapter'?5:4);
    assert.equal(summary.latestPublication.id,ids[source]);
    assert.equal(summary.latestUpdate.id,ids[latest]);
    if(kind==='chapter'){
      assert.equal(rows.get(ids.volume).count,6);
      assert.equal(rows.get(ids.volume).latestPublication.id,ids[source]);
      assert.equal(rows.get(ids.volume).latestUpdate.id,ids['chapter-sole']);
    }
  }
  expanded.push({...tree.find(n=>n.id===ids['tip-a']),id:'sole',parentId:ids['empty-category'],
    authorStatus:'unpublished',publicSince:null,publishedAt:999});
  assert.deepEqual(domain.publicChildSummaries(expanded).get(ids['empty-category']),
    {count:1,latestPublication:null,latestUpdate:null});
});
