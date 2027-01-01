<script setup lang="ts">
import ReaderEventDialog from '~/components/ReaderEventDialog.vue';
const eventDialog=ref<InstanceType<typeof ReaderEventDialog>|null>(null);
const {readerRoot,includePrivate,denied}=useReaderScope();
import type { RecentReaderNode } from '~/types/reader';
import { authorRecoveryPrefix, clearAuthorInput } from '~/composables/useAuthorRecovery';
import { chapterRecoveryPrefix } from '~/utils/chapter-autosave';
import { mobileBackgroundAllowed } from '~/utils/mobile-shell-background';
const { t, language } = useUiLocale();
const route = useRoute();
const router = useRouter();
const logoutBusy = ref(false);
const logoutFailed = ref(false);
const clientReady = ref(false);
const navOpen = ref(false);
const asideOpen = ref(false);
const languageOpen = ref(false);
const header = ref<HTMLElement|null>(null);
const panelTop = ref('4.25rem');
let headerObserver:ResizeObserver|undefined;
function measureHeader() {
  if (!header.value) return;
  panelTop.value = header.value.getBoundingClientRect().height + 'px';
  document.documentElement.style.setProperty('--header-height', panelTop.value);
}
function backToTop() {
  document.getElementById('top')?.focus({ preventScroll:true });
  window.scrollTo({ top:0, left:0, behavior:'instant' });
}
const navToggle = ref<HTMLButtonElement | null>(null);
const asideToggle = ref<HTMLButtonElement | null>(null);
const localeToggle = ref<HTMLButtonElement | null>(null);
const localeContainer = ref<HTMLElement | null>(null);
const navPanel = ref<HTMLElement | null>(null);
const asidePanel = ref<HTMLElement | null>(null);
const mainContent = ref<HTMLElement | null>(null);
const overlayOpen = computed(() => !mobileBackgroundAllowed(navOpen.value ? 'primary' : asideOpen.value ? 'secondary' : 'closed'));
let mobileViewport: MediaQueryList | undefined;
function activeOpener() { return navOpen.value ? navToggle.value : asideOpen.value ? asideToggle.value : null; }
function activePanel() { return navOpen.value ? navPanel.value : asideOpen.value ? asidePanel.value : null; }
function focusable(panel: HTMLElement | null): HTMLElement[] {
  return Array.from(panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:enabled, [tabindex]:not([tabindex="-1"])') ?? [])
    .filter(element => element.getClientRects().length > 0);
}
async function closeMobileMenu(restore = true) {
  const opener = activeOpener();
  navOpen.value = false;
  asideOpen.value = false;
  await nextTick();
  if (restore && !overlayOpen.value && opener?.getClientRects().length) opener.focus();
}
async function toggleMobileMenu(menu: 'nav' | 'aside') {
  if ((menu === 'nav' && navOpen.value) || (menu === 'aside' && asideOpen.value)) {
    await closeMobileMenu();
    return;
  }
  languageOpen.value = false;
  measureHeader();
  navOpen.value = menu === 'nav';
  asideOpen.value = menu === 'aside';
  await nextTick();
  if (!(menu === 'nav' ? navOpen.value : asideOpen.value)) return;
  const panel = activePanel();
  (focusable(panel)[0] ?? panel)?.focus();
}
function onViewportChange(event: MediaQueryListEvent) {
  if (!event.matches && overlayOpen.value) void closeMobileMenu(false);
}
async function toggleLanguageMenu() {
  if (overlayOpen.value) await closeMobileMenu(false);
  languageOpen.value = !languageOpen.value;
}
function dismissLanguageOutside(event: MouseEvent) {
  if (!languageOpen.value || !localeContainer.value || event.composedPath().includes(localeContainer.value)) return;
  languageOpen.value = false;
}
async function closeLanguageMenu() {
  languageOpen.value = false;
  await nextTick();
  if (!overlayOpen.value) localeToggle.value?.focus();
}
function followMobileLink() {
  if (overlayOpen.value) void closeMobileMenu(false).then(() => mainContent.value?.focus());
}
// Menu visibility is a separate cache from the active author editor. Hiding
// stale controls must not clear the editor's authentication/data refs.
const { data: auth, error: authError, clear: clearAuth, refresh: refreshAuth } =
  await useFetch<{ authenticated: boolean }>('/api/auth/me', { key: 'eternalia-author-menu-auth' });
// The preview is an author operation and stays open when only the reader filter changes.
const isChapterPreview=(key:string)=>key.startsWith('reader:chapter-preview:');
function leaveAuthorScope(){
  clearNuxtData(isChapterPreview);
  clearNuxtState(['author-grid-state','author-publication-state','editor-return']);
  if(!includePrivate.value)return;
  includePrivate.value=false;
  const path=router.currentRoute.value.path;
  if(path==='/search')void router.replace('/search');
  else if(path.startsWith('/series/')||path.startsWith('/jump/'))void router.replace('/series');
}
watch(()=>auth.value?.authenticated,authenticated=>{
  if(authenticated===false)leaveAuthorScope();
});
watch(denied,lost=>{
  if(!lost)return;
  denied.value=false;
  leaveAuthorScope();
  clearAuth();
});
watch(includePrivate,enabled=>{
  // Search appends a colon to the reader root, while ordinary requests append a path.
  if(!enabled)clearNuxtData(key=>key.includes('/api/admin/reader')&&!isChapterPreview(key));
  if(overlayOpen.value)void closeMobileMenu();
},{flush:'sync'});
async function recheckMenuAuth() {
  await refreshAuth();
  if (authError.value) {leaveAuthorScope(); clearAuth();}
}
usePublicReaderRevalidation([{clear:clearAuth,refresh:recheckMenuAuth}]);
async function signOut() {
  if (logoutBusy.value || auth.value?.authenticated !== true) return;
  logoutBusy.value = true;
  logoutFailed.value = false;
  try {
    // Close the mobile overlay before the editor's existing route-leave dialog.
    if (overlayOpen.value) await closeMobileMenu(false);
    if (router.currentRoute.value.path !== '/login') {
      const failure = await router.push('/login');
      if (failure || router.currentRoute.value.path !== '/login') return;
    }
    await $fetch('/api/auth/logout', { method: 'POST', body: {} });
    try {
      for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith(authorRecoveryPrefix)) clearAuthorInput(key);
        if (key.startsWith(chapterRecoveryPrefix)) sessionStorage.removeItem(key);
      }
    } catch { /* storage unavailable */ }
    // A full navigation discards private Nuxt payloads and author handoffs.
    window.location.replace('/login');
  } catch {
    logoutFailed.value = true;
    await recheckMenuAuth();
  } finally {
    logoutBusy.value = false;
  }
}
function onAuthFocus() {
  if (document.visibilityState === 'visible') void recheckMenuAuth();
}
const { data: recent, pending: recentPending, error: recentError, clear: clearRecent, refresh: refreshRecent } =
  await useReaderFetch<RecentReaderNode[]>('sidebar',()=>readerRoot.value+'/recent');
const { revalidating: recentRevalidating } = usePublicReaderRevalidation([
  { clear: clearRecent, refresh: refreshRecent },
]);
function dismissMenus(event: KeyboardEvent) {
  if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape') {
    if (overlayOpen.value) { event.preventDefault(); void closeMobileMenu(); }
    else if (languageOpen.value) { event.preventDefault(); void closeLanguageMenu(); }
    return;
  }
  if (event.key !== 'Tab' || !overlayOpen.value) return;
  const opener = activeOpener();
  const panel = activePanel();
  const items = [...(opener ? [opener] : []), ...focusable(panel)];
  if (!items.length) return;
  event.preventDefault();
  const current = items.indexOf(document.activeElement as HTMLElement);
  const next = current < 0 ? (event.shiftKey ? items.length - 1 : 0)
    : (current + (event.shiftKey ? -1 : 1) + items.length) % items.length;
  items[next]?.focus();
}
onMounted(() => {
  clientReady.value = true;
  if (header.value) {
    headerObserver=new ResizeObserver(measureHeader);
    headerObserver.observe(header.value);
  }
  void recheckMenuAuth();
  window.addEventListener('focus', onAuthFocus);
  mobileViewport = window.matchMedia('(max-width: 1100px)');
  mobileViewport.addEventListener('change', onViewportChange);
  window.addEventListener('keydown', dismissMenus);
  document.addEventListener('click', dismissLanguageOutside, true);
});
onBeforeUnmount(() => {
  if (import.meta.client) {
    headerObserver?.disconnect();
    document.documentElement.style.removeProperty('--header-height');
    mobileViewport?.removeEventListener('change', onViewportChange);
    window.removeEventListener('keydown', dismissMenus);
    document.removeEventListener('click', dismissLanguageOutside, true);
    window.removeEventListener('focus', onAuthFocus);
  }
});
watch(() => route.fullPath, () => {
  if (overlayOpen.value) followMobileLink();
  languageOpen.value = false;
  if (import.meta.client) void recheckMenuAuth();
});
// A canonical route owns its series scope. A query can establish scope only
// for the public search, never for an author management route.
const seriesRoot = computed(() => {
  const adminMatch = /^\/admin\/series\/([^/]+)(?:\/|$)/.exec(route.path);
  if (adminMatch) {
    return auth.value?.authenticated === true && typeof route.params.id === 'string'
      ? '/series/' + encodeURIComponent(route.params.id) : null;
  }
  if (route.path.startsWith('/admin')) return null;
  const readerMatch = /^\/series\/([^/]+)(?:\/|$)/.exec(route.path);
  if (readerMatch) return '/series/' + readerMatch[1];
  if (route.path === '/search' && typeof route.query.series === 'string') {
    return '/series/' + encodeURIComponent(route.query.series);
  }
  return null;
});
const navigation = computed(() => {
  const root = seriesRoot.value;
  const areas = [
    ['/stories', t('stories')], ['/settings', t('tips')],
    ['/dictionaries', t('dictionaries')], ['/timeline', t('timeline')],
  ] as const;
  const links: { to:string|null; label:string; startsAreas?:boolean; search?:boolean }[] = [
    { to: '/', label: t('home') },
    { to: '/series', label: t('readerKindSeries') },
    ...areas.map(([path, label]) => ({ to:root ? root + path : null, label, startsAreas:path === '/stories' })),
    { to: root ? '/search?series=' + root.slice('/series/'.length) : '/search', label:t('shellSearch'), search:true },
    ...(auth.value?.authenticated === true ? [{ to: '/admin', label:t('adminHome') }] : []),
  ];
  // The area link is more specific than /series on chapter and reference pages.
  const path = route.path.replace(/\/$/, '') || '/';
  const targets = links.map(link => link.to?.split('?')[0]);
  const active = targets.findLastIndex(target => target && (path === target || path.startsWith(target + '/')));
  return links.map((link, index) => ({
    ...link,
    current: index === active ? (path === targets[index] ? 'page' : 'location') : undefined,
  } as const));
});
function recentLink(node: RecentReaderNode) {
  return '/jump/' + encodeURIComponent(node.id);
}
const recentKindNames = computed<Partial<Record<RecentReaderNode['kind'], string>>>(() => ({
  chapter: t('chapter'), tip: t('tip'), tipSection: t('tipSection'), word: t('word'),
  grammar: t('grammar'), event: t('event'),
}));
function selectLanguage(value: 'ja' | 'en') {
  language.value = value;
  void closeLanguageMenu();
}
useHead({ htmlAttrs: { lang: computed(() => language.value === 'en' ? 'en' : 'ja') } });
</script>
<template>
  <div id="top" tabindex="-1" class="site-shell" :style="{ '--mobile-panel-top': panelTop }">
    <a class="skip-to-content" href="#main-content" :inert="overlayOpen">{{ t('skipToContent') }}</a>
    <header ref="header" class="site-header">
      <div class="header-inner">
        <button ref="asideToggle" type="button" class="aside-toggle icon-button" :disabled="!clientReady" :aria-expanded="asideOpen"
          :aria-label="t('sidebarToggle')" aria-controls="updates-aside" @click="toggleMobileMenu('aside')">
          <span class="menu-glyph" aria-hidden="true"><span /></span>
        </button>
        <NuxtLink class="brand" to="/" :inert="overlayOpen">Eternalia</NuxtLink>
        <nav ref="navPanel" id="global-navigation" tabindex="-1" :inert="asideOpen" :aria-label="t('shellGlobalNav')" class="header-nav" :class="{ 'is-open': navOpen }">
          <template v-for="link in navigation" :key="link.label">
            <span v-if="link.startsAreas" class="nav-divider" aria-hidden="true" />
            <NuxtLink v-if="link.to" :to="link.to" :aria-current="link.current" :class="{ 'nav-search': link.search }" @click="followMobileLink()">
              <i v-if="link.search" class="bi bi-search" aria-hidden="true" />{{ link.label }}
            </NuxtLink>
            <span v-else role="link" aria-disabled="true" class="nav-disabled">{{ link.label }}</span>
            <span v-if="link.search" class="nav-divider" aria-hidden="true" />
          </template>
          <label v-if="auth?.authenticated" class="author-reader-switch">
            <input type="checkbox" role="switch" v-model="includePrivate" :disabled="!clientReady" />
            {{ language==='en'?'Include unpublished and private':'未公開・非公開も表示' }}
          </label>
          <NuxtLink v-if="!auth?.authenticated" class="login-link"  to="/login" @click="followMobileLink()">{{ t('loginTitle') }}</NuxtLink>
          <div v-else class="logout-slot">
            <ActionButton data-author-logout :disabled="!clientReady || logoutBusy" @click="signOut">{{ t('studioLogout') }}</ActionButton>
          </div>
        </nav>
        <div class="header-actions">
          <div ref="localeContainer" class="locale-container">
            <button ref="localeToggle" type="button" class="locale-switch icon-button" :disabled="!clientReady"
              :aria-label="t('selectLanguage')" :aria-expanded="languageOpen" aria-controls="language-list"
              @click="toggleLanguageMenu()">
              <i class="bi bi-globe" aria-hidden="true" />
            </button>
            <div v-if="languageOpen" id="language-list" class="language-dropdown" role="group" :aria-label="t('selectLanguage')">
              <button type="button" :aria-pressed="language === 'ja'" @click="selectLanguage('ja')">日本語</button>
              <button type="button" :aria-pressed="language === 'en'" @click="selectLanguage('en')">English</button>
            </div>
          </div>
          <button ref="navToggle" type="button" class="nav-toggle icon-button" :disabled="!clientReady"
            :aria-label="t('navigationToggle')" :aria-expanded="navOpen" aria-controls="global-navigation"
            @click="toggleMobileMenu('nav')">
            <span class="menu-glyph" aria-hidden="true"><span /></span>
          </button>
        </div>
      </div>
    </header>
    <div v-if="overlayOpen" class="mobile-menu-backdrop" aria-hidden="true" @click="closeMobileMenu()" />
    <div class="site-content">
      <aside ref="asidePanel" id="updates-aside" tabindex="-1" :inert="navOpen" class="site-aside" :class="{ 'is-open': asideOpen }" :aria-label="t('shellAside')">
        <section class="stone-panel">
          <h2>{{ t('recent') }}</h2>
          <ReadingSkeleton v-if="recentRevalidating || recentPending" :label="t('readerLoadingRecent')" :lines="2" />
          <div v-else-if="recentError" role="alert">
            <p class="error-text">{{ t('recentLoadError') }}</p>
            <ActionButton variant="solid" @click="refreshRecent()">{{ t('retry') }}</ActionButton>
          </div>
          <ol v-else-if="recent?.length" class="recent-aside-list">
            <li v-for="node in recent.slice(0, 10)" :key="node.id">
              <NuxtLink class="recent-aside-item" :to="recentLink(node)"
                :aria-labelledby="'recent-aside-title-' + node.id" :aria-describedby="'recent-aside-meta-' + node.id"
                :aria-haspopup="node.kind==='event'?'dialog':undefined"
                @click.capture="node.kind==='event'?eventDialog?.show($event,node,node.seriesId,asidePanel):followMobileLink()">
                <span :id="'recent-aside-title-' + node.id" class="recent-aside-title">{{ node.content.title }}</span>
                <span :id="'recent-aside-meta-' + node.id" class="recent-aside-meta note">
                  <span><span class="recent-series-name">{{ node.seriesTitle }}</span> - <span class="recent-kind">{{ recentKindNames[node.kind] ?? node.kind }}</span></span>
                  <RecentUpdateDates :item="node" />
                </span>
              </NuxtLink>
            </li>
          </ol>
          <p v-else>{{ t('noRecent') }}</p>
          <ReaderEventDialog v-if="!recentRevalidating && recent?.length" ref="eventDialog" />
        </section>
      </aside>
      <main ref="mainContent" id="main-content" :inert="overlayOpen" class="site-main" tabindex="-1">
        <p v-if="logoutFailed" role="alert" class="error-text">{{ t('shellLogoutFailed') }}</p>
        <slot />
        <div class="page-top-panel"><ActionButton href="#top" @click="backToTop"><i class="bi bi-arrow-up-circle" aria-hidden="true" /> {{ t('backToTop') }}</ActionButton></div>
      </main>
    </div>
    <footer class="site-footer" :inert="overlayOpen">
      <small>Eternalia — {{ t('shellFooterDescription') }} <NuxtLink v-if="auth?.authenticated" to="/admin">{{ t('adminHome') }}</NuxtLink></small>
    </footer>
    <AppDialogHost />
  </div>
</template>
<style scoped>
.header-actions { margin-left:auto; display:flex; align-self:stretch; gap:.5rem; }
.locale-container { position:relative; display:flex; }
.icon-button {
  position:relative; display:grid; place-items:center; align-self:stretch; flex:none;
  width:var(--size-action-min); min-height:var(--size-action-min); padding:0; border:0;
  color:var(--color-action-bright-outline); background:transparent; font-size:1.35rem;
}
.icon-button::before {
  content:""; position:absolute; width:var(--size-action-min); height:var(--size-action-min);
  border:1px solid currentColor; pointer-events:none;
}
.icon-button:is(:focus-visible,:active,[aria-expanded=true])::before { border-color:transparent; }
.icon-button:enabled:focus-visible {
  background:var(--color-action-bright); outline:2px solid var(--color-focus-ring); outline-offset:-2px;
}
@media (hover:hover) {
  .icon-button:enabled:hover { background:var(--color-action-bright-hover); }
  .icon-button:enabled:hover::before { border-color:transparent; }
}
.icon-button:enabled:active { background:var(--color-action-bright-pressed); }
.icon-button:enabled[aria-expanded=true] {
  --color-focus-ring:var(--color-focus-dark);
  background:var(--color-background-menu); color:var(--color-text-menu);
}
@media (hover:hover) {
  .icon-button:enabled[aria-expanded=true]:hover { background:var(--color-background-nav); }
}
.icon-button:enabled[aria-expanded=true]:active { background:var(--color-action-primary-pressed); }
.author-reader-switch {
  display:flex; align-items:center; gap:var(--space-action-gap); min-height:var(--size-action-min);
  cursor:pointer; font-size:var(--font-size-s); color:var(--color-text-header);
  --thumb-on:var(--color-background-header);
}
.author-reader-switch input {
  appearance:none; flex:none; width:46px; height:26px; margin:0; padding:3px;
  border:2px solid currentColor; border-radius:1rem; background:transparent;
  color:inherit; box-sizing:border-box; cursor:pointer;
}
.author-reader-switch input::before {
  content:""; display:block; width:16px; height:16px; border-radius:50%;
  background:currentColor; transition:transform .16s ease;
}
.author-reader-switch input:checked { background:currentColor; }
.author-reader-switch input:checked::before { transform:translateX(20px); background:var(--thumb-on); }
.nav-toggle.icon-button,.aside-toggle.icon-button { display:none; }
.menu-glyph { display:grid; gap:5px; }
.menu-glyph span,.menu-glyph::before,.menu-glyph::after { content:""; width:22px; height:2px; background:currentColor; transition:transform .18s ease; }
[aria-expanded=true] .menu-glyph span { transform:scaleX(0); }
[aria-expanded=true] .menu-glyph::before { transform:translateY(7px) rotate(45deg); }
[aria-expanded=true] .menu-glyph::after { transform:translateY(-7px) rotate(-45deg); }
.language-dropdown { --color-focus-ring:var(--color-focus-dark); position:absolute;z-index:120;right:0;top:calc(100% + .4rem);
  display:grid;min-width:10rem;padding:.5rem;gap:.5rem;background:var(--color-background-base);border:1px solid var(--color-border-base); box-shadow:0 10px 25px var(--color-shadow); }
.language-dropdown button { color:var(--color-text-base);background:transparent;border:1px solid currentColor;padding:.6rem;text-align:left; }
.language-dropdown button:hover,.language-dropdown button[aria-pressed="true"] { background:var(--color-background-soft); }
.recent-aside-list { list-style:none;padding:0;margin:0;display:grid;gap:.6rem; }
.recent-aside-list li { border-bottom:1px solid var(--color-border-base);overflow-wrap:anywhere; }
.recent-aside-item { display:grid;gap:.35rem;padding:.5rem .25rem;text-decoration:none; }
.recent-aside-item:hover,.recent-aside-item:focus-visible { background:var(--color-background-soft); }
.recent-aside-title { text-decoration:underline; }
.recent-aside-meta { display:grid;gap:.2rem;font-size:var(--font-size-s); }
.mobile-menu-backdrop { position:fixed;inset:0;z-index:60;background:var(--color-backdrop);touch-action:none; }
:global(body:has(.mobile-menu-backdrop)) { overflow:hidden; }
@media(max-width:1100px) {
  .author-reader-switch { color:var(--color-text-base); --thumb-on:var(--color-background-base); }
  .author-reader-switch input:checked { color:var(--color-action-primary-outline); }
  .nav-toggle.icon-button,.aside-toggle.icon-button {
    display:grid;min-width:44px;min-height:44px;padding:0;margin:0;line-height:1;
    touch-action:manipulation;
  }


  .header-inner { flex-wrap:nowrap;gap:clamp(.3rem,2vw,1.2rem);padding-inline:.75rem; }
  .header-nav,.site-aside {
    position:fixed;z-index:70;top:var(--mobile-panel-top);bottom:0;
    width:min(19rem,85vw);max-height:calc(100dvh - var(--mobile-panel-top));
    overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;
    padding:1rem .5rem;padding-bottom:calc(1rem + env(safe-area-inset-bottom));
    background:var(--color-background-base);box-shadow:0 8px 24px var(--color-shadow);
    border:1px solid var(--color-border-base);
  }
  .header-nav,.site-aside {
    --color-focus-ring:var(--color-focus-dark);
    visibility:hidden; pointer-events:none;
    transition:transform .2s ease,visibility 0s linear .2s;
  }
  .header-nav { transform:translateX(100%); }
  .site-aside { transform:translateX(-100%); }
  .header-nav.is-open,.site-aside.is-open {
    visibility:visible; pointer-events:auto; transform:none; transition-delay:0s;
  }
  .site-aside { left:0; padding-left:calc(.5rem + env(safe-area-inset-left)); }
  .site-aside > .stone-panel { padding:0;border:0;box-shadow:none; }
  .header-nav { right:0; padding-right:calc(.5rem + env(safe-area-inset-right)); }
  .header-nav a,.header-nav button[data-author-logout] { min-height:44px;display:flex;align-items:center;overflow-wrap:anywhere; }
  .header-nav a, .header-nav .nav-disabled, .header-nav button[data-author-logout] { color:var(--color-text-base); }
  .header-nav a:visited { color:var(--color-text-base); }
}
/* When the initial text size grows, keep all three controls inside the
   viewport. The brand gets its own row without reducing text size. */
@media (width < 20em) and (max-width: 1100px) {
  .header-inner {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    justify-items: center;
    padding: 0;
    gap: 0;
  }
  .brand { grid-area: 1 / 1 / 2 / -1; line-height: 1.2; overflow-wrap: anywhere; }
  .header-actions { display: contents; }
  .locale-container { align-self:stretch; }
  .icon-button { width: clamp(44px, 25vw, 2.7rem); height: max(44px, 2rem); padding: 0; line-height: 1; margin: 0; }
  .language-dropdown { left: 50%; right: auto; transform: translateX(-50%); width: min(10rem, 100vw - 1rem); min-width: 0; }
}
@media (forced-colors:active) {
  .menu-glyph { forced-color-adjust:none; color:ButtonText; }
  .author-reader-switch input, .author-reader-switch input:checked {
    forced-color-adjust:none; color:ButtonText; --thumb-on:ButtonFace;
  }
}
@media (prefers-reduced-motion:reduce) {
  .header-nav,.site-aside,.menu-glyph span,.menu-glyph::before,.menu-glyph::after,.author-reader-switch input::before { transition:none; }
}
</style>
