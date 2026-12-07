import type { Ref } from 'vue';
import type { AuthorNode } from '~/types/author';

// Route context only: no editor data or mutation state is shared here.
export function useAdminSeriesNavigation(seriesId: Ref<string>, current: () => string) {
  const { t } = useUiLocale();
  const requestFetch = useRequestFetch();
  const key = computed(() => 'admin-series-navigation:' + seriesId.value);
  const { data, status, refresh } = useAsyncData(key, async () => {
    const id = seriesId.value;
    const auth = await requestFetch<{ authenticated: boolean }>('/api/auth/me');
    if (!auth.authenticated) return { id, authenticated: false, name: null };
    const nodes = await requestFetch<AuthorNode[]>('/api/admin/nodes');
    const series = nodes.find(node => node.id === id && node.kind === 'series' && node.parentId === null);
    return { id, authenticated: true, name: series?.draft.title ?? null };
  }, {
    // SSR payload is only a hydration optimization, never a refresh result.
    getCachedData: (cacheKey, nuxtApp, context) =>
      context.cause === 'initial' && nuxtApp.isHydrating ? nuxtApp.payload.data[cacheKey] : undefined,
  });
  // Revalidate the author and the name after SSR; never render a stale name while checking.
  onMounted(() => { void refresh(); });
  const authenticated = computed(() => status.value === 'success' && data.value?.id === seriesId.value && data.value.authenticated);
  const seriesName = computed(() => authenticated.value ? data.value?.name ?? null : null);
  const root = computed(() => '/admin/series/' + encodeURIComponent(seriesId.value));
  const items = computed(() => [
    { label: t('home'), to: '/' },
    { label: t('adminHome'), to: '/admin' },
    { label: t('studioKindSeries'), to: '/admin/series' },
    ...(seriesName.value !== null ? [{ label: seriesName.value, to: root.value }] : []),
    { label: current() },
  ]);
  return { items, root, seriesName, authenticated, status, refresh };
}
