/**
 * Manual real HTTP acceptance: built NestJS + Nuxt + PostgreSQL.
 * Prerequisites: npm run build, npm run db:migrate, DATABASE_URL.
 * Run: node --env-file-if-exists=.env scripts/check-http-acceptance.mjs
 * This is HTTP/SSR integration, not an actual browser or Discord OAuth E2E.
 */
import { deepStrictEqual } from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { normalizeCatJUnit } from './run-cat-vitest-suite-junit.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must point to a migrated PostgreSQL database');
}
if (process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB !== '1' || process.env.NODE_ENV === 'production') {
  throw new Error('HTTP acceptance seeds data and synthetic sessions: explicitly allow an empty disposable test DB only');
}

const tmp = await mkdtemp(join(tmpdir(), 'eternalia-http-'));
const port = Number(process.env.HTTP_WEB_PORT || 34110);
const apiPort = Number(process.env.HTTP_API_PORT || 34111);
const fixture = join(tmp, 'fixture.json');
const env = {
  ...process.env,
  HTTP_FIXTURE_FILE: fixture,
  HTTP_BASE_URL: 'http://127.0.0.1:' + port,
  HTTP_API_URL: 'http://127.0.0.1:' + apiPort,
  API_PORT: String(apiPort),
  NITRO_PORT: String(port),
  NUXT_API_INTERNAL_URL: 'http://127.0.0.1:' + apiPort,
  // CI/local acceptance uses only synthetic sessions in an isolated database.
  // Never pass real Discord OAuth credentials to the spawned test processes.
  APP_ORIGIN: 'http://127.0.0.1:' + port,
  DISCORD_CLIENT_ID: '123456789012345678',
  DISCORD_CLIENT_SECRET: 'test-placeholder-not-a-discord-secret',
  DISCORD_AUTHOR_USER_ID: '123456789012345678',
  HTTP_ACCEPTANCE_TEST_AUTHOR_ID: '123456789012345678',
};
const processes = [];

async function command(args) {
  const child = spawn(process.execPath, args, { cwd: process.cwd(), env, stdio: 'inherit' });
  const code = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', resolve);
  });
  if (code !== 0) throw new Error(args.join(' ') + ' exited with code ' + code);
}
function server(args) {
  const child = spawn(process.execPath, args, { cwd: process.cwd(), env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', data => process.stdout.write(data));
  child.stderr.on('data', data => process.stderr.write(data));
  processes.push(child);
  return child;
}
async function ready(url) {
  for (let i = 0; i < 60; i++) {
    try {
      const result = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (result.ok) return;
    } catch { /* wait for startup */ }
    await delay(500);
  }
  throw new Error('Timed out waiting for server: ' + url);
}

try {
  // Seed only into the explicitly configured database. The resulting records
  // remain for inspection; use a disposable test database, never production.
  console.log('NOTICE: this command inserts test records into DATABASE_URL.');
  if (process.env.NODE_ENV === 'production') {
    throw new Error('HTTP acceptance cannot seed a production environment');
  }
  await command(['scripts/seed-http-acceptance.mjs']);
  server(['apps/api/dist/main.js']);
  server(['apps/web/.output/server/index.mjs']);
  await ready('http://127.0.0.1:' + apiPort + '/api/health');
  await ready('http://127.0.0.1:' + port + '/');
  if (process.env.HTTP_CAPACITY_CAT_FLOW) {
    // The selected canonical check uses the same disposable DB and actual servers.
    const work = 'Lifecycle/Works/InProgress/eternalia.w04.http-capacity/work.json';
    const stage = process.env.HTTP_CAPACITY_CAT_STAGE;
    if (!['red', 'green'].includes(stage)) throw new Error('Invalid CAT capacity stage');
    const child = spawn('python3', [process.env.HTTP_CAPACITY_CAT_FLOW, 'run', '--work', work,
      '--id', stage + '-chapter', '--execute'], { cwd: process.cwd(), env, stdio: 'inherit' });
    const code = await new Promise((resolve, reject) => {
      child.once('error', reject); child.once('exit', resolve);
    });
    if (code !== 0) throw new Error('Canonical capacity check exited with code ' + code);
  } else {
  // Browser interactions use the synthetic author session before HTTP tests
  // revoke that fixture during their logout assertion.
  // Collect all browser failures, run the independent HTTP suites as well,
  // and fail the whole command rather than silently succeeding with red JUnit.
  const failures = [];
  if (process.env.HTTP_BROWSER_ACCEPTANCE === '1') {
    // Observe the seed fixture before later suites publish additional recent items.
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-route', 'apps/web/browser-acceptance/reader-route.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-route', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-list-actions', 'apps/web/browser-acceptance/w09-list-actions.test.mjs']); } catch (error) { failures.push({ suite: 'browser-list-actions', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-hierarchy', 'apps/web/browser-acceptance/reader-hierarchy.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-hierarchy', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-screen-context', 'apps/web/browser-acceptance/reader-screen-context.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-screen-context', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-language-following', 'apps/web/browser-acceptance/reader-language-following.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-language-following', error: String(error) }); console.error(String(error)); }
    // Inspect every independent suite in one CI run; report failures together.
    try { await command(['scripts/run-test-junit.mjs', 'browser-auth-boundary', 'apps/web/browser-acceptance/author-csrf-oauth.test.mjs']); } catch (error) { failures.push({ suite: 'browser-auth-boundary', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-author-reader-scope', 'apps/web/browser-acceptance/author-reader-scope.test.mjs']); } catch (error) { failures.push({ suite: 'browser-author-reader-scope', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-grid-shell', 'apps/web/browser-acceptance/admin-grid-shell.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-grid-shell', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-mobile-touch', 'apps/web/browser-acceptance/mobile-touch-editor.test.mjs']); } catch (error) { failures.push({ suite: 'browser-mobile-touch', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-chapter-autosave', 'apps/web/browser-acceptance/author-chapter-autosave.test.mjs']); } catch (error) { failures.push({ suite: 'browser-chapter-autosave', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-tip-category-move', 'apps/web/browser-acceptance/author-tip-category-move.test.mjs']); } catch (error) { failures.push({ suite: 'browser-tip-category-move', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-publication-published-parent', 'apps/web/browser-acceptance/author-publication-published-parent.test.mjs']); } catch (error) { failures.push({ suite: 'browser-publication-published-parent', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-soft-delete', 'apps/web/browser-acceptance/author-soft-delete.test.mjs']); } catch (error) { failures.push({ suite: 'browser-soft-delete', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-timeline-integer', 'apps/web/browser-acceptance/author-timeline-integer-year.test.mjs']); } catch (error) { failures.push({ suite: 'browser-timeline-integer', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-locale-switch', 'apps/web/browser-acceptance/locale-switch.test.mjs']); } catch (error) { failures.push({ suite: 'browser-locale-switch', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-shell-keyboard-bypass', 'apps/web/browser-acceptance/shell-keyboard-bypass.test.mjs']); } catch (error) { failures.push({ suite: 'browser-shell-keyboard-bypass', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-locale', 'apps/web/browser-acceptance/reader-locale.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-locale', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-timeline-comparison-empty', 'apps/web/browser-acceptance/timeline-comparison-empty.test.mjs']); } catch (error) { failures.push({ suite: 'browser-timeline-comparison-empty', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-document-title', 'apps/web/browser-acceptance/document-title.test.mjs']); } catch (error) { failures.push({ suite: 'browser-document-title', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-search-locale', 'apps/web/browser-acceptance/search-locale-live.test.mjs']); } catch (error) { failures.push({ suite: 'browser-search-locale', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-series-first-ia', 'apps/web/browser-acceptance/series-first-ia.test.mjs']); } catch (error) { failures.push({ suite: 'browser-series-first-ia', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-author-create-navigation', 'apps/web/browser-acceptance/author-create-navigation.test.mjs']); } catch (error) { failures.push({ suite: 'browser-author-create-navigation', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-author-detail-edit', 'apps/web/browser-acceptance/author-detail-edit-navigation.test.mjs']); } catch (error) { failures.push({ suite: 'browser-author-detail-edit', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-author-management-locale-dom', 'apps/web/browser-acceptance/author-management-locale-dom.test.mjs']); } catch (error) { failures.push({ suite: 'browser-author-management-locale-dom', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-author-editor-memo-locale-dom', 'apps/web/browser-acceptance/author-editor-memo-locale-dom.test.mjs']); } catch (error) { failures.push({ suite: 'browser-author-editor-memo-locale-dom', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-author-reference-memos', 'apps/web/browser-acceptance/author-reference-memos.test.mjs']); } catch (error) { failures.push({ suite: 'browser-author-reference-memos', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-author-series-management', 'apps/web/browser-acceptance/author-series-management.test.mjs']); } catch (error) { failures.push({ suite: 'browser-author-series-management', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-ui6-public-collection-dom', 'apps/web/browser-acceptance/ui6-public-collection-dom.test.mjs']); } catch (error) { failures.push({ suite: 'browser-ui6-public-collection-dom', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reactive-common-locale', 'apps/web/browser-acceptance/reactive-common-locale.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reactive-common-locale', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-detail-jst', 'apps/web/browser-acceptance/reader-detail-jst-display.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-detail-jst', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-chapter-pages-nojs', 'apps/web/browser-acceptance/chapter-pages-nojs.test.mjs']); } catch (error) { failures.push({ suite: 'browser-chapter-pages-nojs', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-public-search-privacy', 'apps/web/browser-acceptance/publication-search-privacy.test.mjs']); } catch (error) { failures.push({ suite: 'browser-public-search-privacy', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-public-search-resume', 'apps/web/browser-acceptance/public-search-resume-revalidation.test.mjs']); } catch (error) { failures.push({ suite: 'browser-public-search-resume', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-detail-resume', 'apps/web/browser-acceptance/public-reader-detail-resume.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-detail-resume', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-home-collection-resume', 'apps/web/browser-acceptance/public-home-collection-resume.test.mjs']); } catch (error) { failures.push({ suite: 'browser-home-collection-resume', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-public-recent-navigation', 'apps/web/browser-acceptance/public-recent-navigation.test.mjs']); } catch (error) { failures.push({ suite: 'browser-public-recent-navigation', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-public-series-resume', 'apps/web/browser-acceptance/public-series-resume.test.mjs']); } catch (error) { failures.push({ suite: 'browser-public-series-resume', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-public-four-domain-resume', 'apps/web/browser-acceptance/public-four-domain-resume.test.mjs']); } catch (error) { failures.push({ suite: 'browser-public-four-domain-resume', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-search-metadata-snapshot', 'apps/web/browser-acceptance/search-metadata-snapshot.test.mjs']); } catch (error) { failures.push({ suite: 'browser-search-metadata-snapshot', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-search-cross-series', 'apps/web/browser-acceptance/public-search-cross-series-isolation.test.mjs']); } catch (error) { failures.push({ suite: 'browser-search-cross-series', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-search-compound', 'apps/web/browser-acceptance/public-search-compound-filters.test.mjs']); } catch (error) { failures.push({ suite: 'browser-search-compound', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-author-error-locale', 'apps/web/browser-acceptance/author-api-error-locale.test.mjs']); } catch (error) { failures.push({ suite: 'browser-author-error-locale', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-publication-jst', 'apps/web/browser-acceptance/author-jst-publication.test.mjs']); } catch (error) { failures.push({ suite: 'browser-publication-jst', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-canonical-publication-actions', 'apps/web/browser-acceptance/canonical-publication-actions.test.mjs']); } catch (error) { failures.push({ suite: 'browser-canonical-publication-actions', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-publication-grid', 'apps/web/browser-acceptance/publication-grid.test.mjs']); } catch (error) { failures.push({ suite: 'browser-publication-grid', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-editor-publication-status', 'apps/web/browser-acceptance/editor-publication-status.test.mjs']); } catch (error) { failures.push({ suite: 'browser-editor-publication-status', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-batch-publication-language', 'apps/web/browser-acceptance/batch-publication-language.test.mjs']); } catch (error) { failures.push({ suite: 'browser-batch-publication-language', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-selected-schedule-save', 'apps/web/browser-acceptance/selected-schedule-save.test.mjs']); } catch (error) { failures.push({ suite: 'browser-selected-schedule-save', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-review-publication-and-controls', 'apps/web/browser-acceptance/review-publication-and-controls.test.mjs']); } catch (error) { failures.push({ suite: 'browser-review-publication-and-controls', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-visibility-actions', 'apps/web/browser-acceptance/visibility-actions.test.mjs']); } catch (error) { failures.push({ suite: 'browser-visibility-actions', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-publication-targets', 'apps/web/browser-acceptance/publication-targets.test.mjs']); } catch (error) { failures.push({ suite: 'browser-publication-targets', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-publication-route', 'apps/web/browser-acceptance/publication-route.test.mjs']); } catch (error) { failures.push({ suite: 'browser-publication-route', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-order-route', 'apps/web/browser-acceptance/order-route.test.mjs']); } catch (error) { failures.push({ suite: 'browser-order-route', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-editor-route', 'apps/web/browser-acceptance/editor-route.test.mjs']); } catch (error) { failures.push({ suite: 'browser-editor-route', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-timeline-period', 'apps/web/browser-acceptance/timeline-period-filter.test.mjs']); } catch (error) { failures.push({ suite: 'browser-timeline-period', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-dictionary-compound-filters', 'apps/web/browser-acceptance/dictionary-compound-filters.test.mjs']); } catch (error) { failures.push({ suite: 'browser-dictionary-compound-filters', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-dictionary-filter-history', 'apps/web/browser-acceptance/dictionary-filter-history.test.mjs']); } catch (error) { failures.push({ suite: 'browser-dictionary-filter-history', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-dictionary-detail-navigation', 'apps/web/browser-acceptance/dictionary-detail-navigation.test.mjs']); } catch (error) { failures.push({ suite: 'browser-dictionary-detail-navigation', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-dictionary-spelling-order', 'apps/web/browser-acceptance/dictionary-spelling-order.test.mjs']); } catch (error) { failures.push({ suite: 'browser-dictionary-spelling-order', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-language-class-manual-order', 'apps/web/browser-acceptance/language-class-manual-order.test.mjs']); } catch (error) { failures.push({ suite: 'browser-language-class-manual-order', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-word-class-input-master', 'apps/web/browser-acceptance/word-class-input-master.test.mjs']); } catch (error) { failures.push({ suite: 'browser-word-class-input-master', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-word-class-guidance', 'apps/web/browser-acceptance/word-class-guidance.test.mjs']); } catch (error) { failures.push({ suite: 'browser-word-class-guidance', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-word-pos-field', 'apps/web/browser-acceptance/word-pos-field.test.mjs']); } catch (error) { failures.push({ suite: 'browser-word-pos-field', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-structured-fields', 'apps/web/browser-acceptance/structured-fields.test.mjs']); } catch (error) { failures.push({ suite: 'browser-structured-fields', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-word-published-draft-redirect', 'apps/web/browser-acceptance/word-published-draft-redirect.test.mjs']); } catch (error) { failures.push({ suite: 'browser-word-published-draft-redirect', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-word-duplicate-editor-handoff', 'apps/web/browser-acceptance/word-duplicate-editor-handoff.test.mjs']); } catch (error) { failures.push({ suite: 'browser-word-duplicate-editor-handoff', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-row-buffer', 'apps/web/browser-acceptance/row-buffer.test.mjs']); } catch (error) { failures.push({ suite: 'browser-row-buffer', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-catalog-ui-cutover', 'apps/web/browser-acceptance/catalog-ui-cutover.test.mjs']); } catch (error) { failures.push({ suite: 'browser-catalog-ui-cutover', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-series-page-context', 'apps/web/browser-acceptance/series-page-context.test.mjs']); } catch (error) { failures.push({ suite: 'browser-series-page-context', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-oauth-recovery', 'apps/web/browser-acceptance/oauth-recovery.test.mjs']); } catch (error) { failures.push({ suite: 'browser-oauth-recovery', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser', 'apps/web/browser-acceptance/browser-acceptance.test.mjs']); } catch (error) { failures.push({ suite: 'browser', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-public-child-summaries', 'apps/web/browser-acceptance/public-child-summaries.test.mjs']); } catch (error) { failures.push({ suite: 'browser-public-child-summaries', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-fixed-collection-add', 'apps/web/browser-acceptance/fixed-collection-add.test.mjs']); } catch (error) { failures.push({ suite: 'browser-fixed-collection-add', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-master-fixed-create', 'apps/web/browser-acceptance/master-fixed-create.test.mjs']); } catch (error) { failures.push({ suite: 'browser-master-fixed-create', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-collection-limit-feedback', 'apps/web/browser-acceptance/collection-limit-feedback.test.mjs']); } catch (error) { failures.push({ suite: 'browser-collection-limit-feedback', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-search-context-feedback', 'apps/web/browser-acceptance/search-context-feedback.test.mjs']); } catch (error) { failures.push({ suite: 'browser-search-context-feedback', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-grid-state-feedback', 'apps/web/browser-acceptance/grid-state-feedback.test.mjs']); } catch (error) { failures.push({ suite: 'browser-grid-state-feedback', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-excerpts-history', 'apps/web/browser-acceptance/reader-excerpts-history.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-excerpts-history', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-mutation-feedback', 'apps/web/browser-acceptance/mutation-feedback.test.mjs']); } catch (error) { failures.push({ suite: 'browser-mutation-feedback', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-order-editor-feedback', 'apps/web/browser-acceptance/order-editor-feedback.test.mjs']); } catch (error) { failures.push({ suite: 'browser-order-editor-feedback', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-reader-contract-verification', 'apps/web/browser-acceptance/reader-contract-verification.test.mjs']); } catch (error) { failures.push({ suite: 'browser-reader-contract-verification', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-grid-context', 'apps/web/browser-acceptance/admin-grid-context.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-grid-context', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-management-entry-context', 'apps/web/browser-acceptance/management-entry-context.test.mjs']); } catch (error) { failures.push({ suite: 'browser-management-entry-context', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-form-control-consistency', 'apps/web/browser-acceptance/form-control-consistency.test.mjs']); } catch (error) { failures.push({ suite: 'browser-form-control-consistency', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-management-table-actions', 'apps/web/browser-acceptance/management-table-actions.test.mjs']); } catch (error) { failures.push({ suite: 'browser-management-table-actions', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-dialog-target-layout', 'apps/web/browser-acceptance/dialog-target-layout.test.mjs']); } catch (error) { failures.push({ suite: 'browser-dialog-target-layout', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-success-feedback', 'apps/web/browser-acceptance/success-feedback.test.mjs']); } catch (error) { failures.push({ suite: 'browser-success-feedback', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-chapter-save-feedback', 'apps/web/browser-acceptance/chapter-save-feedback.test.mjs']); } catch (error) { failures.push({ suite: 'browser-chapter-save-feedback', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-preset-row-identity', 'apps/web/browser-acceptance/preset-row-identity.test.mjs']); } catch (error) { failures.push({ suite: 'browser-preset-row-identity', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-preset-limit-feedback', 'apps/web/browser-acceptance/preset-limit-feedback.test.mjs']); } catch (error) { failures.push({ suite: 'browser-preset-limit-feedback', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-character-following-editor', 'apps/web/browser-acceptance/character-following-editor.test.mjs']); } catch (error) { failures.push({ suite: 'browser-character-following-editor', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-series-context-read', 'apps/web/browser-acceptance/admin-series-context-read.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-series-context-read', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-grid-filters', 'apps/web/browser-acceptance/admin-grid-filters.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-grid-filters', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-grid-projection', 'apps/web/browser-acceptance/admin-grid-projection.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-grid-projection', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-publication-order-read', 'apps/web/browser-acceptance/admin-publication-order-read.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-publication-order-read', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-chapter-preview-read', 'apps/web/browser-acceptance/admin-chapter-preview-read.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-chapter-preview-read', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-reference-read', 'apps/web/browser-acceptance/admin-reference-read.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-reference-read', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-editor-entry', 'apps/web/browser-acceptance/admin-editor-entry.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-editor-entry', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-editor-route-transition', 'apps/web/browser-acceptance/editor-route-transition.test.mjs']); } catch (error) { failures.push({ suite: 'browser-editor-route-transition', error: String(error) }); console.error(String(error)); }
    try { await command(['scripts/run-test-junit.mjs', 'browser-admin-editor-context', 'apps/web/browser-acceptance/admin-editor-context.test.mjs']); } catch (error) { failures.push({ suite: 'browser-admin-editor-context', error: String(error) }); console.error(String(error)); }
    for (const suite of ['management-audit', 'parent-editor-review', 'catalog-memo-candidates']) {
      try {
        await command(['scripts/run-test-junit.mjs', 'browser-' + suite, 'apps/web/browser-acceptance/' + suite + '.test.mjs']);
      } catch (error) {
        failures.push({ suite: 'browser-' + suite, error: String(error) });
        console.error(error);
      }
    }
    // Generated reader IA requires the same real services and Chromium as acceptance.
    // Keep its exact-ID JUnit receipt separate from Node test-runner manifests.
    try {
      await mkdir('artifacts/alpha-cat-junit', { recursive: true });
      await command(['scripts/run-cat-vitest-suite-junit.mjs', '--report', 'artifacts/alpha-cat-junit/reader-required-ia.xml', '--process', 'eternalia.ui.reader-required-ia', '--ids', 'case.reader.required.ia', '--', 'apps/web/tests/generated/cat_case_reader_required_ia_080440471660.test.ts']);
    } catch (error) { failures.push({ suite: 'cat-reader-required-ia', error: String(error) }); console.error(String(error)); }
    try {
      await command(["scripts/run-cat-vitest-suite-junit.mjs","--report","artifacts/alpha-cat-junit/duplicate-handoff.xml","--process","eternalia.dictionary.duplicate-editor-handoff","--ids","case.create.changed,case.create.empty,case.create.ineligible,case.create.invalid-handoff,case.create.limit,case.create.missing,case.create.nav-fail,case.create.read-fail,case.create.retry,case.create.success,case.rename.changed,case.rename.empty,case.rename.ineligible,case.rename.invalid-handoff,case.rename.limit,case.rename.missing,case.rename.nav-fail,case.rename.nonmeaning-changed,case.rename.read-fail,case.rename.retry,case.rename.success","--","apps/web/tests/generated/cat_case_create_changed_53fa4846dbac.test.ts","apps/web/tests/generated/cat_case_create_empty_ab8e24baea6d.test.ts","apps/web/tests/generated/cat_case_create_ineligible_f45df3a4108f.test.ts","apps/web/tests/generated/cat_case_create_invalid_handoff_731c0c4279f6.test.ts","apps/web/tests/generated/cat_case_create_limit_2ecc1f67bd77.test.ts","apps/web/tests/generated/cat_case_create_missing_d4905289e742.test.ts","apps/web/tests/generated/cat_case_create_nav_fail_5f5ae66d391d.test.ts","apps/web/tests/generated/cat_case_create_read_fail_2d127b2d2908.test.ts","apps/web/tests/generated/cat_case_create_retry_7f6e80930383.test.ts","apps/web/tests/generated/cat_case_create_success_534e815f89da.test.ts","apps/web/tests/generated/cat_case_rename_changed_4c0d1a2edaa4.test.ts","apps/web/tests/generated/cat_case_rename_empty_8ef5eba72d50.test.ts","apps/web/tests/generated/cat_case_rename_ineligible_4e52bbe93f6b.test.ts","apps/web/tests/generated/cat_case_rename_invalid_handoff_845a72f61ed4.test.ts","apps/web/tests/generated/cat_case_rename_limit_d50ca2b81f8e.test.ts","apps/web/tests/generated/cat_case_rename_missing_39f91020cb91.test.ts","apps/web/tests/generated/cat_case_rename_nav_fail_e2810053f4bd.test.ts","apps/web/tests/generated/cat_case_rename_nonmeaning_changed_d85ab988c4d3.test.ts","apps/web/tests/generated/cat_case_rename_read_fail_ba830b1f55dd.test.ts","apps/web/tests/generated/cat_case_rename_retry_32e8138243e8.test.ts","apps/web/tests/generated/cat_case_rename_success_44afd72a0a4d.test.ts"]);
    } catch (error) { failures.push({ suite: 'cat-duplicate-handoff', error: String(error) }); console.error(String(error)); }
    try {
      await command(['scripts/run-cat-vitest-suite-junit.mjs', '--report', 'artifacts/alpha-cat-junit/reference-domains.xml', '--process', 'eternalia.author.reference-domains', '--ids', 'case.context.open', '--', 'apps/web/tests/generated/cat_case_context_open_0d725f2c3a5c.test.ts']);
    } catch (error) { failures.push({ suite: 'cat-reference-domains', error: String(error) }); console.error(String(error)); }
    // Keep a separate receipt for each viewport/typography variant.
    const keyboardIds = ['case.focus.option', 'case.focus.link'];
    for (const [work, processId, ids, timeout] of [
      ['eternalia.reader.timeline-keyboard', 'eternalia.reader.timeline-keyboard', keyboardIds, 120000],
      ['eternalia.reader.timeline-keyboard-reflow', 'eternalia.reader.timeline-keyboard', keyboardIds, 120000],
      ['eternalia.ui.form-control-reflow', 'eternalia.ui.form-control-consistency', ['case.empty', 'case.restore'], 360000],
    ]) {
      const suite = work.split('.').at(-1);
      try {
        // current.test.ts follows a single queue item. CI needs the complete generated suite.
        const generated = `Lifecycle/Works/InProgress/${work}/CAT/Generated`;
        const vectors = JSON.parse(await readFile(join(generated, 'Vectors.json'), 'utf8'));
        deepStrictEqual(vectors.cases.map(item => item.id).sort(), [...ids].sort(), `${work} CAT selection changed`);
        const test = join(generated, 'regression.test.ts');
        const report = join(tmp, `${suite}.xml`);
        await command(['node_modules/vitest/vitest.mjs', 'run', test, '--maxWorkers=1',
          `--testTimeout=${timeout}`, '--reporter=junit', `--outputFile=${report}`]);
        const xml = normalizeCatJUnit(await readFile(report, 'utf8'), processId, ids);
        await writeFile(`artifacts/alpha-cat-junit/${suite}.xml`, xml);
      } catch (error) {
        failures.push({ suite: `cat-${suite}`, error: String(error) });
        console.error(error);
      }
    }
  }  // Run separate boundary tests before the main suite revokes the synthetic author session.
  await command(['scripts/run-test-junit.mjs', 'http-write-boundary', 'apps/api/http-acceptance/author-write-boundary.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-revision-conflict', 'apps/api/http-acceptance/author-revision-conflict.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-publication-four-domain', 'apps/api/http-acceptance/publication-schedule-crossdomain.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-related-tip-privacy', 'apps/api/http-acceptance/related-tip-http-privacy.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-request-id', 'apps/api/http-acceptance/request-id.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-public-clock-boundary', 'apps/api/http-acceptance/public-http-clock-boundary.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-word-published-spelling', 'apps/api/http-acceptance/word-published-snapshot-collision.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-word-pos-create-master', 'apps/api/http-acceptance/word-pos-create-master.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-word-pos-stable-id', 'apps/api/http-acceptance/word-pos-stable-id.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-auth-attempt-audit', 'apps/api/http-acceptance/auth-attempt-audit.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http-public-scoped-read', 'apps/api/http-acceptance/public-scoped-read.test.mjs']);
  await command(['scripts/run-test-junit.mjs', 'http', 'apps/api/http-acceptance/http-acceptance.test.mjs']);
  if (failures.length > 0) {
    const suites = failures.map(failure => failure.suite).join(', ');
    throw new Error('Browser acceptance suites failed: ' + suites);
  }
  }
} finally {
  for (const child of processes) child.kill();
  await rm(tmp, { recursive: true, force: true });
}
