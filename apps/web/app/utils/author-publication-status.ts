import { ref, onMounted, onBeforeUnmount } from 'vue';
import { canReadPublished } from '@eternalia/contracts';
import type { AdminManagementNode } from '@eternalia/contracts';
type PublicationNode = Pick<AdminManagementNode,'id'|'kind'|'parentId'|'draft'|'published'|'live'|'isPublic'|'publicSince'>;

export type AuthorPublicationStatus<T extends PublicationNode = PublicationNode> =
  | { label: 'pubNoSnapshot' | 'pubSelfPrivate' | 'pubDateUnset' | 'pubVisible' | 'gridStatusUnavailable' }
  | { label: 'pubAncestorPrivate'; ancestor: T }
  | { label: 'pubPending'; startsAt: number };

export function publicationTone(label:AuthorPublicationStatus['label']) {
  switch (label) {
    case 'pubVisible': return 'readable';
    case 'pubSelfPrivate': return 'private';
    case 'pubNoSnapshot':
    case 'pubPending': return 'unpublished';
    case 'pubDateUnset':
    case 'pubAncestorPrivate': return 'restricted';
    case 'gridStatusUnavailable': return undefined;
  }
}

export function authorPublicationStatus<T extends PublicationNode>(node: T, byId: ReadonlyMap<string, T>, now: number | null): AuthorPublicationStatus<T> {
  if (!node.published) return { label: 'pubNoSnapshot' };
  if (!node.isPublic) return { label: 'pubSelfPrivate' };
  if (node.publicSince === null) return { label: 'pubDateUnset' };
  if (now === null || !Number.isFinite(now)) return { label: 'gridStatusUnavailable' };
  // Draft moves cannot change the published ancestor chain. Missing legacy
  // snapshot-parent data retains the existing draft-parent fallback.
  const active = (item:PublicationNode) => item.publicSince !== null && item.publicSince > now ? item.live : undefined;
  const path = [node], seen = new Set([node.id]);
  let current = node;
  while (true) {
    const old = active(current);
    const parentId = old ? old.parentId : current.published?.parentId !== undefined ? current.published.parentId : current.parentId;
    if (parentId === null) break;
    const parent = byId.get(parentId);
    if (!parent || seen.has(parentId)) return { label: 'gridStatusUnavailable' };
    seen.add(parentId);
    path.unshift(parent);
    current = parent;
  }
  if (current.kind !== 'series') return { label: 'gridStatusUnavailable' };
  const gate = (item: PublicationNode) => ({ isPublic: item.isPublic, publicSinceEpochMs: active(item)?.since ?? item.publicSince });
  const blocked = path.slice(0, -1).find(item => !canReadPublished([gate(item)], item.published !== null, now));
  if (blocked) return { label: 'pubAncestorPrivate', ancestor: blocked };
  if (!active(node) && node.publicSince > now) return { label: 'pubPending', startsAt: node.publicSince };
  return { label: canReadPublished(path.map(gate), path.every(item => item.published !== null), now) ? 'pubVisible' : 'gridStatusUnavailable' };
}

/** Anchor publication deadlines to server time, never the browser wall clock. */
export function useAuthorPublicationClock(readNodes: () => readonly Pick<PublicationNode,'publicSince'>[]) {
  const authorityNow = ref<number | null>(null);
  let serverEpoch: number | null = null, anchor = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  function stop() { if (timer !== undefined) clearTimeout(timer); timer = undefined; }
  function tick() {
    stop();
    if (disposed || serverEpoch === null) return;
    const now = Math.floor(serverEpoch + Math.max(0, performance.now() - anchor));
    authorityNow.value = now;
    let next = Infinity;
    for (const node of readNodes()) {
      if (node.publicSince !== null && node.publicSince > now) next = Math.min(next, node.publicSince);
    }
    if (Number.isFinite(next)) timer = setTimeout(tick, Math.max(1, Math.min(next - now, 2147483647)));
  }
  function setServerTime(sampled: number | null) {
    if (disposed) return;
    stop();
    serverEpoch = sampled;
    if (sampled === null) { authorityNow.value = null; return; }
    anchor = performance.now();
    tick();
  }
  function resume() { if (!document.hidden) tick(); }
  onMounted(() => {
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', resume);
  });
  onBeforeUnmount(() => {
    disposed = true;
    stop();
    window.removeEventListener('focus', tick);
    document.removeEventListener('visibilitychange', resume);
  });
  return { authorityNow, setServerTime, isDisposed: () => disposed };
}
