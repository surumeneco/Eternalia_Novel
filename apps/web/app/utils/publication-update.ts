import type { UiMessageKey } from '../composables/useUiLocale';
import type { AdminManagementNode } from '@eternalia/contracts';
import { formatJstLocalDateTime, parseJstLocalDateTime } from './jst-publication-time.ts';

type Operation = 'publish' | 'show' | 'hide' | 'schedule';
export interface PublicationResult {
  ok: boolean;
  id: string;
  revision: number;
  isPublic: boolean;
  publicSince: number | null;
  publishedAt: number | null;
}

export function savedSchedule(node: AdminManagementNode): string {
  return node.publicSince === null ? '' : formatJstLocalDateTime(node.publicSince) ?? '';
}

// A partially filled datetime-local also has value "". Only a valid empty
// field is a request to clear the start. Hiding never needs to consume edits.
export function planPublication(node: AdminManagementNode, op: Operation, input: string, invalid: boolean) {
  if ((op === 'schedule' || op === 'show') && !node.published) return null;
  const capture = op === 'publish' || (op === 'show' && !node.isPublic);
  const useInput = capture || op === 'schedule';
  const parsed = input ? parseJstLocalDateTime(input) : null;
  if (op !== 'hide' && (invalid || (input !== '' && parsed === null))) return null;
  // Preserve the full server timestamp (including milliseconds) on an unchanged field.
  const time = useInput && input !== savedSchedule(node) ? parsed : node.publicSince;
  const isPublic = op === 'publish' ? node.kind !== 'word' || node.isPublic
    : op === 'schedule' ? node.isPublic : op === 'show';
  const body = { expectedRevision: node.revision, publicSince: time,
    ...(op === 'publish' ? {} : {isPublic}) };
  return { node, body, isPublic, capture, submitted: useInput ? input : undefined,
    endpoint: op === 'publish' ? 'publish' : 'visibility',
    serverTime: time === null && (op === 'publish' || isPublic) };
}
export type PublicationPlan = NonNullable<ReturnType<typeof planPublication>>;

export function publicationSuccess(plan: PublicationPlan, clock: number | null, key: UiMessageKey): UiMessageKey {
  if (!plan.capture || !plan.isPublic || plan.body.publicSince === null ||
      clock === null || plan.body.publicSince <= clock) return key;
  return key === 'pubResultApply' ? 'pubScheduleUpdated' : 'pubScheduleSaved';
}

export function matchesPublication(plan: PublicationPlan, result: PublicationResult | undefined,
  actual: AdminManagementNode | undefined): boolean {
  if (!result?.ok || result.id !== plan.node.id || !actual || actual.id !== result.id ||
      result.revision !== plan.body.expectedRevision + 1 || actual.revision !== result.revision ||
      result.isPublic !== plan.isPublic || actual.isPublic !== result.isPublic ||
      actual.publicSince !== result.publicSince || (actual.published?.publishedAt ?? null) !== result.publishedAt) return false;
  if (plan.serverTime ? result.publicSince === null : result.publicSince !== plan.body.publicSince) return false;
  return plan.capture
    ? !!actual.published && actual.published.value?.title === plan.node.draft.title && actual.published.parentId === plan.node.parentId
    : result.publishedAt === (plan.node.published?.publishedAt ?? null);
}
