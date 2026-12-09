import type { UiMessageKey } from '../composables/useUiLocale';
import type { AuthorNode } from '../types/author';
type HierarchyNode = Pick<AuthorNode,'id'|'kind'|'parentId'>;

type SnapshotTarget = { kind: string; isPublic: boolean; published: object | null };

// Publish captures the saved draft; only non-word items are made public by
// that operation. Ancestor visibility and schedules do not select the verb.
export function snapshotActionLabel(node: SnapshotTarget): UiMessageKey {
  if (node.kind === 'word' && !node.isPublic) return 'pubActionPrivateApply';
  if (node.isPublic && node.published !== null) return 'pubActionApply';
  return 'pubActionPublish';
}

export function snapshotActionMessages(node: SnapshotTarget): { label: UiMessageKey; confirmation: UiMessageKey; success: UiMessageKey } {
  const label = snapshotActionLabel(node);
  if (label === 'pubActionPrivateApply') return { label, confirmation: 'pubConfirmPrivateApply', success: 'pubResultPrivateApply' };
  if (label === 'pubActionApply') return { label, confirmation: 'pubConfirmApply', success: 'pubResultApply' };
  return { label, confirmation: 'pubConfirmPublish', success: 'pubResultPublish' };
}

// Visibility is a separate explicit operation. A transition from private to
// public captures the current saved draft; preserving a setting never does.
export function visibilityActionMessages(node: Pick<SnapshotTarget, 'isPublic' | 'published'>, nextVisibility: boolean): {
  label: UiMessageKey; confirmation: UiMessageKey; success: UiMessageKey | null;
} {
  if (nextVisibility) {
    if (node.published === null) return { label: 'pubVisibilityShow', confirmation: 'pubPublishFirst', success: null };
    if (node.isPublic) return { label: 'pubKeepPublic', confirmation: 'pubConfirmKeepPublic', success: 'pubResultKeepPublic' };
    return { label: 'pubActionPublish', confirmation: 'pubConfirmPublish', success: 'pubResultPublish' };
  }
  if (!node.isPublic) return { label: 'pubKeepPrivate', confirmation: 'pubConfirmKeepPrivate', success: 'pubResultKeepPrivate' };
  return { label: 'studioHide', confirmation: 'pubConfirmHide', success: 'pubResultHide' };
}

// The two individual endpoints overlap only for a private non-word with a
// snapshot. Use the existing visibility transition there (revision change
// and saved-draft capture); never collapse the private-word snapshot action.
export function individualPublicationActions(node: SnapshotTarget): { snapshot: boolean; visibility: boolean } {
  return {
    snapshot: node.kind === 'word' || node.isPublic || node.published === null,
    visibility: node.isPublic || node.published !== null,
  };
}

// Publication confirmation identifies the saved draft that is being acted on,
// not the previous published hierarchy used for effective reader visibility.
export function publicationDraftAncestry<T extends HierarchyNode>(node: T, byId: ReadonlyMap<string, T>): T[] {
  const path: T[] = [];
  const visited = new Set<string>();
  let current: T | undefined = node;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}

export function publicationTargetParents<T extends HierarchyNode>(node: T, byId: ReadonlyMap<string, T>, includeSeries: boolean): T[] {
  return publicationDraftAncestry(node, byId).slice(0, -1).filter(parent => includeSeries || parent.kind !== 'series');
}
