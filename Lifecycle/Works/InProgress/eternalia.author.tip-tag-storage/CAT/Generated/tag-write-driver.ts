import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { createNode, editNode, type Library } from '../../../../../../packages/contracts/src/novel.js';

export function observeWrite(operation: 'create' | 'edit', kind: string, count: number) {
  const series = randomUUID(), category = randomUUID(), tip = randomUUID();
  const content = (ids: string[]) => ({ title: '資料', body: '原稿', details: { tagIds: JSON.stringify(ids) } });
  const root = createNode({ nodes: [] }, { id: series, kind: 'series', content: { title: '作品', body: '', details: {} }, now: 1 });
  const library = createNode(root, { id: category, kind: 'category', parentId: series, content: { title: '分類', body: '', details: {} }, now: 2 });
  const read = (state: Library) => state.nodes.find(node => node.id === tip);
  const create = (ids: string[]) => createNode(library, { id: tip, kind: 'tip', parentId: category, content: content(ids), now: 3 });
  const original = operation === 'create' ? library : create([randomUUID(), randomUUID()]);
  const before = structuredClone(original);
  // The same identifiers in opposite order expose an accidental sort on either path.
  const ids = Array.from({ length: count }, (_, i) => 'abcdef01-2345-4abc-8abc-' + i.toString(16).padStart(12, '0'));
  if (operation === 'edit') ids.reverse();
  if (kind === '重複') ids.push(ids[0]!.toUpperCase());
  else if (kind === '形式不正') ids.push('not-an-id');
  else if (kind !== '有効') throw new Error('Unknown tag input');
  let next: Library;
  try {
    next = operation === 'create' ? create(ids) : editNode(original, tip, read(original)!.revision, content(ids), 4);
  } catch (error) {
    if ((error as { code?: string })?.code !== 'bad-request') throw error;
    if (!isDeepStrictEqual(original, before)) throw new Error('Rejected write changed the library');
    return { '出力.結果': 'bad-request', '出力.保存内容': read(original) ? '変更前' : '未作成' };
  }
  const stored = JSON.parse(read(next)!.draft.details.tagIds!);
  return { '出力.結果': '保存', '出力.保存内容': isDeepStrictEqual(stored, ids) ? '入力順' : '不一致' };
}

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(trigger: string, input: Record<string, string>) {
      if (trigger !== '設定作成' && trigger !== '設定更新') throw new Error('Unknown setting operation');
      return observeWrite(trigger === '設定作成' ? 'create' : 'edit', input['入力.タグ列']!, 257);
    },
  };
}
