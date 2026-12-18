/**
 * Explicit reorder is a publication-affecting author operation.
 * It changes only siblings of the same kind, with revision checks for all
 * affected nodes. Reader order changes only when the author invokes it.
 */
import { type Kind, type Library, type NovelNode, domainError } from './novel.js';
export interface ReorderRequest {
  parentId: string | null;
  kind: Kind;
  orderedIds: string[];
  expectedRevisions: Record<string, number>;
}
export function reorderSiblings(library: Library, request: ReorderRequest, now: number): Library {
  if (!request || !Array.isArray(request.orderedIds) || !Number.isSafeInteger(now) || now < 0) {
    domainError('bad-request', '並べ替え入力が不正です。');
  }
  if (!request.expectedRevisions || typeof request.expectedRevisions !== 'object' ||
    Array.isArray(request.expectedRevisions)) domainError('bad-request', '改訂番号の指定が必要です。');
  if (typeof request.kind !== 'string' || !['series','volume','part','chapter',
    'category','tip','tipSection','language','word','grammar','periodization','event'].includes(request.kind)) {
    domainError('bad-request', '対象の種類が不正です。');
  }
  const parentKinds: Record<Kind, Kind | null> = {
    series: null, volume: 'series', part: 'volume', chapter: 'part',
    category: 'series', tip: 'category', tipSection: 'tip',
    language: 'series', word: 'language', grammar: 'language',
    periodization: 'series', event: 'periodization',
  };
  if (!(request.parentId === null || typeof request.parentId === 'string')) {
    domainError('bad-request', '親IDが不正です。');
  }
  const parent = request.parentId === null
    ? null : library.nodes.find(node => node.id === request.parentId);
  if (parentKinds[request.kind] === null
    ? request.parentId !== null
    : !parent || parent.deletedAt != null || parent.kind !== parentKinds[request.kind]) {
    domainError('bad-request', '並べ替え対象の親子階層が不正です。');
  }
  // This list is only used for membership and revision checks; orderedIds
  // alone determines the resulting sibling order.
  const siblings = library.nodes.filter(n => n.deletedAt == null && n.parentId === request.parentId && n.kind === request.kind);
  const orderedIdSet = new Set(request.orderedIds);
  if (siblings.length !== request.orderedIds.length || orderedIdSet.size !== siblings.length ||
    !siblings.every(n => orderedIdSet.has(n.id))) {
    domainError('bad-request', '同じ階層の全項目を指定する必要があります。');
  }
  for (const sibling of siblings) {
    if (sibling.revision !== request.expectedRevisions[sibling.id]) {
      domainError('conflict', '並べ替え対象が別の編集によって更新されています。');
    }
  }
  const next = structuredClone(library);
  // Only requested siblings are looked up below. Preserve last-match semantics
  // for repeated IDs without indexing unrelated nodes in a large library.
  const byId = new Map<string, NovelNode>();
  for (const node of next.nodes) {
    if (orderedIdSet.has(node.id)) byId.set(node.id, node);
  }
  // Reserve public-only siblings whose drafts have moved elsewhere. Explicit
  // reorder affects only the requested siblings, not other public categories.
  const reserved = new Set<number>();
  for (const node of next.nodes) {
    if (node.deletedAt != null || node.kind !== request.kind || orderedIdSet.has(node.id)) continue;
    const outgoing = node.publicSince !== null && node.publicSince > now ? node.previous?.snapshot : null;
    for (const edition of [node.published,outgoing]) {
      if (edition && (edition.parentId !== undefined ? edition.parentId : node.parentId) === request.parentId)
        reserved.add(edition.order ?? node.order);
    }
  }
  let rank = 0;
  for (const id of request.orderedIds) {
    const node = byId.get(id);
    if (!node) domainError('not-found', '項目が見つかりません。');
    while (reserved.has(rank)) rank++;
    if (rank > 2147483647) domainError('bad-request', '順序の上限に達しました。');
    const publicHere = node.published &&
      (node.published.parentId !== undefined ? node.published.parentId : node.parentId) === request.parentId;
    const oldPublicRank = node.published?.order ?? node.order;
    const outgoing = node.publicSince !== null && node.publicSince > now ? node.previous?.snapshot : null;
    const liveHere = outgoing && outgoing.parentId === request.parentId;
    if (node.order !== rank || (publicHere && oldPublicRank !== rank) || (liveHere && outgoing.order !== rank)) {
      if (liveHere) outgoing.order = rank;
      if (node.published) node.published.order = publicHere ? rank : oldPublicRank;
      node.order = rank;
      node.revision++;
      node.updatedAt = now;
    }
    rank++;
  }
  return next;
}
