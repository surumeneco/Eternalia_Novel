import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual as same } from 'node:util';
import { createNode, editNode, type Library } from '../../../../../../packages/contracts/src/novel.js';

function checkTagStorage() {
  const series = randomUUID(), category = randomUUID(), tip = randomUUID();
  const content = (ids: string[]) => ({ title: '資料', body: '原稿', details: { tagIds: JSON.stringify(ids) } });
  const root = createNode({ nodes: [] }, { id: series, kind: 'series', content: {title:'作品',body:'',details:{}}, now: 1 });
  const library = createNode(root, { id: category, kind: 'category', parentId: series, content: {title:'分類',body:'',details:{}}, now: 2 });
  const create = (ids: string[]) => createNode(library, {id:tip, kind:'tip', parentId:category, content:content(ids), now:3});
  const read = (state: Library) => state.nodes.find(node => node.id === tip)!;
  const input = Array.from({length:1024}, () => randomUUID());
  const initial = create(input.slice(0,3));
  const edit = (ids: string[]) => editNode(initial, tip, read(initial).revision, content(ids), 4);
  const capture = (action: (ids:string[]) => Library, ids: string[]) => {
    try {
      const stored = JSON.parse(read(action(ids)).draft.details.tagIds!);
      return same(stored, ids) ? 'ordered' : 'mismatch';
    } catch (error) {
      if ((error as {code?:string})?.code !== 'bad-request') throw error;
      return 'rejected';
    }
  };
  const results = [0, 29, 30, 31, 256, 257, 1024].map(count => {
    const ids = input.slice(0, count);
    const row = { count, created: capture(create, ids), edited: capture(edit, [...ids].reverse()) };
    console.log('CM-12 storage', JSON.stringify(row));
    return row;
  });
  const invalidTail = (id: string) => [create,edit].every(action =>
    [31,257].every(n => capture(action,[...input.slice(0,n),id]) === 'rejected'));
  return {
    '出力.作成順': results.every(row => row.created === 'ordered'),
    '出力.更新順': results.every(row => row.edited === 'ordered'),
    '出力.重複拒否': invalidTail(input[0]!.toUpperCase()),
    '出力.形式拒否': invalidTail('not-an-id'),
  };
}

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '設定タグ保存' || input['入力.操作'] !== '保存') throw new Error('Unknown storage operation');
      return checkTagStorage();
    },
  };
}
