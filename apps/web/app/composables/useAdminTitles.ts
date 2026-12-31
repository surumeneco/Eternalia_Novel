import type { AdminManagementNode } from '@eternalia/contracts';
import { publicationDraftAncestry } from '~/utils/publication-action';

type NamedNode = Pick<AdminManagementNode, 'id'|'kind'|'parentId'|'draft'|'order'>;

/** Use saved positions so that filtering and a pending reorder cannot rename a target. */
export function useAdminTitles(byId: ComputedRef<ReadonlyMap<string, NamedNode>>) {
  const duplicates = computed(() => {
    const first = new Map<string, string>();
    const repeated = new Set<string>();
    for (const node of byId.value.values()) {
      const key = JSON.stringify([node.parentId, node.kind, node.draft.title]);
      const previous = first.get(key);
      if (previous) {
        repeated.add(previous);
        repeated.add(node.id);
      } else first.set(key, node.id);
    }
    return repeated;
  });
  function displayTitle(node: NamedNode, alwaysShowNumber = false) {
    return alwaysShowNumber || duplicates.value.has(node.id)
      ? node.draft.title + ' (#' + (node.order + 1) + ')' : node.draft.title;
  }
  function rowLabel(node: NamedNode) {
    return publicationDraftAncestry(node, byId.value)
      .filter(item => item.kind !== 'series' || item.id === node.id)
      .map(item => displayTitle(item)).join(' › ');
  }
  return { displayTitle, rowLabel };
}
