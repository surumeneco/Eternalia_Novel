import { duplicateTitleIds, type AdminManagementNode } from '@eternalia/contracts';
import { publicationDraftAncestry } from '~/utils/publication-action';

type NamedNode = Pick<AdminManagementNode, 'id'|'kind'|'parentId'|'draft'|'order'>;

export function numberedTitle(title:string, position?:number) {
  return position===undefined ? title : title+' (#'+position+')';
}

/** Use saved positions so that filtering and a pending reorder cannot rename a target. */
export function useAdminTitles(byId: ComputedRef<ReadonlyMap<string, NamedNode>>) {
  const duplicates = computed(() => duplicateTitleIds(byId.value.values(), node=>node.draft.title));
  function displayTitle(node: NamedNode, alwaysShowNumber = false) {
    return numberedTitle(node.draft.title, alwaysShowNumber || duplicates.value.has(node.id) ? node.order+1 : undefined);
  }
  function rowLabel(node: NamedNode) {
    return publicationDraftAncestry(node, byId.value)
      .filter(item => item.kind !== 'series' || item.id === node.id)
      .map(item => displayTitle(item)).join(' › ');
  }
  return { displayTitle, rowLabel };
}
