import type { AdminEditorRead, AdminEditorNode } from '@eternalia/contracts';

// The publication clock and the returned rows belong to the same read.
export async function fetchEditorSnapshot(read:AdminEditorRead) {
  const response = await $fetch.raw<AdminEditorNode[]>('/api/admin/editor-context',{query:{...read}});
  if (!Array.isArray(response._data)) throw new Error('Missing author nodes');
  const sampled = Number(response.headers.get('X-Eternalia-Server-Time'));
  return { nodes: response._data, sampled: Number.isSafeInteger(sampled) && sampled > 0 ? sampled : null };
}
