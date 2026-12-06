import type { UiMessageKey } from '../composables/useUiLocale';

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
