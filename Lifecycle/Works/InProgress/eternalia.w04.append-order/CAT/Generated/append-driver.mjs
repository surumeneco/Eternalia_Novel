import assert from 'node:assert/strict';
import { createNode, newLibrary, softDeleteNode, publishNode, setVisibility } from '../../../../../../packages/contracts/dist/index.js';
const now = 1800000000000;
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const add = (library, n) => createNode(library, { id:id(n), kind:'series', parentId:null, now,
  content:{title:`Series ${n}`,body:'',details:{}} });
export function createDriver() {
  return {
    async prepare(){}, async observeState(){return {};},
    async trigger(name, input) {
      assert.equal(name, '欠番末尾追加');
      const max = input['入力.既存最大'];
      let db = add(add(newLibrary(), 1), 2);
      db = publishNode(db, id(1), 1, now);
      db = setVisibility(db, id(1), 1, false, null, now+1);
      db = softDeleteNode(db, id(1), 2, now+2);
      // An imported sparse but valid INTEGER order is equivalent to a deletion gap.
      db.nodes.find(n=>n.id===id(2)).order = max;
      const before = structuredClone(db);
      const result = add(db, 3);
      assert.deepEqual(db, before);
      assert.deepEqual(result.nodes.filter(n=>n.id!==id(3)), before.nodes);
      const order = result.nodes.find(n=>n.id===id(3)).order;
      console.log(JSON.stringify({max, order, remaining:result.nodes.filter(n=>n.deletedAt==null).map(n=>n.order)}));
      return {'出力.追加順序':order};
    }
  };
}
