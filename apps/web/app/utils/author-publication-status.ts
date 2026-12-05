import { ref, onMounted, onBeforeUnmount } from 'vue';
import { canReadPublished } from '@eternalia/contracts';
import type { AuthorNode } from '~/types/author';

export type AuthorPublicationStatus =
  | { label: 'pubNoSnapshot' | 'pubSelfPrivate' | 'pubDateUnset' | 'pubVisible' | 'gridStatusUnavailable' }
  | { label: 'pubAncestorPrivate'; ancestor: AuthorNode }
  | { label: 'pubPending'; startsAt: number };

export function authorPublicationStatus(node: AuthorNode, byId: ReadonlyMap<string, AuthorNode>, now: number | null): AuthorPublicationStatus {
  if (!node.published) return { label: 'pubNoSnapshot' };
  if (!node.isPublic) return { label: 'pubSelfPrivate' };
  if (node.publicSince === null) return { label: 'pubDateUnset' };
  if (now === null || !Number.isFinite(now)) return { label: 'gridStatusUnavailable' };
  // Draft moves cannot change the published ancestor chain. Missing legacy
  // snapshot-parent data retains the existing draft-parent fallback.
  const path = [node], seen = new Set([node.id]);
  let current = node;
  while (true) {
    const parentId = current.published?.parentId !== undefined ? current.published.parentId : current.parentId;
    if (parentId === null) break;
    const parent = byId.get(parentId);
    if (!parent || seen.has(parentId)) return { label: 'gridStatusUnavailable' };
    seen.add(parentId);
    path.unshift(parent);
    current = parent;
  }
  if (current.kind !== 'series') return { label: 'gridStatusUnavailable' };
  const gate = (item: AuthorNode) => ({ isPublic: item.isPublic, publicSinceEpochMs: item.publicSince });
  const blocked = path.slice(0, -1).find(item => !canReadPublished([gate(item)], item.published !== null, now));
  if (blocked) return { label: 'pubAncestorPrivate', ancestor: blocked };
  if (node.publicSince > now) return { label: 'pubPending', startsAt: node.publicSince };
  return { label: canReadPublished(path.map(gate), path.every(item => item.published !== null), now) ? 'pubVisible' : 'gridStatusUnavailable' };
}

/** Anchor publication deadlines to server time, never the browser wall clock. */
export function useAuthorPublicationClock(readNodes: () => readonly AuthorNode[]) {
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
