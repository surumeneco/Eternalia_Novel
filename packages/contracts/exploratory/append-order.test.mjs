import test from 'node:test';
import assert from 'node:assert/strict';
import { createNode, moveTip, newLibrary, publishNode, publicTree, setVisibility, softDeleteNode } from '../dist/index.js';
const now = 1800000000000;
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const add = (db,n,kind,parent=null) => createNode(db,{id:id(n),kind,parentId:parent===null?null:id(parent),now,content:{title:`${kind} ${n}`,body:'',details:{}}});
const get = (db,n) => db.nodes.find(node=>node.id===id(n));
const pub = (db,n) => publishNode(db,id(n),get(db,n).revision,now);
const del = (db,n) => {
  db = pub(db,n);
  db = setVisibility(db,id(n),get(db,n).revision,false,null,now+1);
  return softDeleteNode(db,id(n),get(db,n).revision,now+2);
};
test('A-BE08: append after first/middle deletion retains sibling order and history',()=>{
  let db = add(add(add(newLibrary(),1,'series'),2,'series'),3,'series');
  db = del(db,2);
  const before = structuredClone(db);
  const next = add(db,4,'series');
  assert.equal(get(next,4).order,3);
  assert.deepEqual(next.nodes.slice(0,-1),before.nodes);
  assert.deepEqual(db,before);
  db = del(next,4);
  assert.equal(get(add(db,5,'series'),5).order,3,'deleted final order does not reserve a slot');
});
test('A-BE08: scope allocation by parent and kind, including empty sibling lists',()=>{
  let db = add(add(newLibrary(),1,'series'),2,'series');
  db = add(add(add(db,3,'category',1),4,'category',1),5,'category',1);
  db = del(db,4);
  db = add(add(add(db,6,'category',2),7,'volume',1),8,'category',1);
  assert.deepEqual([6,7,8].map(n=>get(db,n).order),[0,0,3]);
});
test('A-BE08 / AC-46: reserve old published category position during a draft move',()=>{
  let db = add(newLibrary(),1,'series');
  db = add(add(db,2,'category',1),3,'category',1);
  db = add(add(db,4,'tip',2),5,'tip',2);
  for (const n of [1,2,3,4,5]) db = pub(db,n);
  db = moveTip(db,id(5),get(db,5).revision,id(3),now+1);
  const before = structuredClone(db);
  db = pub(add(db,6,'tip',2),6);
  assert.equal(get(db,6).order,2);
  assert.deepEqual(get(db,5),get(before,5));
  assert.deepEqual(publicTree(db,id(1),now+2).filter(n=>n.kind==='tip'&&n.parentId===id(2)).map(n=>n.order),[0,1,2]);
  db = add(db,7,'tip',3);
  assert.equal(get(db,7).order,1);
  db = pub(db,5);
  assert.equal(get(db,5).order,2);
});
