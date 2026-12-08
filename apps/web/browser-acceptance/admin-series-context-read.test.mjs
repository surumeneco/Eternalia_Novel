import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeAdminSeriesContextRead } from './admin-series-context-read-observer.mjs';

test('A-BE01: author series context uses only requested name and preserves authorization', { timeout: 120000 }, async () => {
  const result = await observeAdminSeriesContextRead();
  assert.ok(Object.values(result).every(Boolean), JSON.stringify(result));
});
