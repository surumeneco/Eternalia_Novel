import test from 'node:test';
import assert from 'node:assert/strict';
import { groupOrder, adjacentMove, sameSiblings } from '../app/utils/grid-order.ts';

const nodes = [
  ['series',null,0], ['a','series',1], ['b','series',2],
  ['part-a','a',0], ['part-b','b',0], ['part-a2','a',1],
  ['x','part-a',1], ['y','part-a',2], ['z','part-b',1], ['w','part-a2',1],
].map(([id,parentId,order]) => ({id,parentId,order,draft:{title:id}}));
const byId = new Map(nodes.map(n=>[n.id,n]));
const rows = nodes.slice(-4).reverse();

test('grid groups by every ancestor before ordering siblings, independent of response order', () => {
  assert.deepEqual(groupOrder(rows,byId).map(row=>row.id),['x','y','w','z']);
  assert.deepEqual(groupOrder(rows,byId,['y','x']).map(row=>row.id),['y','x','w','z']);
  assert.deepEqual(rows.map(n=>n.id), ['w','z','y','x']);
});
test('incomplete, stale or renamed sibling sets cannot be reordered', () => {
  const siblings = nodes.slice(6,8);
  assert.ok(sameSiblings(siblings, [...siblings]));
  assert.equal(sameSiblings(siblings.slice(1),siblings),false);
  assert.equal(sameSiblings(siblings,[...siblings].reverse()),false);
  assert.equal(sameSiblings(siblings,[siblings[0],{...siblings[1],draft:{title:'edited'}}]),false);
  assert.deepEqual(adjacentMove(['x','y'],'x',1), ['y','x']);
  assert.equal(adjacentMove(['x','y'],'y',1),null);
  assert.equal(adjacentMove(['x','y'],'z',1),null);
});
