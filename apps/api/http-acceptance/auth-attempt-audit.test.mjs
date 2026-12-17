import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeAuthAttempt } from './auth-attempt-audit-observer.mjs';

test('AU-05: correlate authentication outcomes and storage failures without secrets', { timeout: 180000 }, async () => {
  for (const [scenario, destination, issued, records] of [
    ['設定済開始', 'Discord', false, []],
    ['未設定開始', 'unavailable', false, ['start/failure/unavailable']],
    ['開始時障害', 'failed', false, ['start/failure/failed']],
    ['完了時障害', 'failed', false, ['callback/failure/failed']],
    ['本人', '管理画面', true, ['callback/success/success']],
    ['使用済み', 'invalid', false, ['callback/failure/invalid']],
    ['取消', 'cancelled', false, ['callback/failure/cancelled']],
    ['別人', 'denied', false, ['callback/failure/denied']],
    ['提供元障害', 'provider', false, ['callback/failure/provider']],
    ['未設定', 'unavailable', false, ['callback/failure/unavailable']],
  ]) {
    assert.deepEqual(await observeAuthAttempt(scenario), { destination, issued, records }, scenario);
  }
});
