import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeDialogTargetLayout } from './dialog-target-layout-observer.mjs';

test('A-DS10/13: batch confirmation actions remain visible and target list scrolls independently', { timeout: 90000 }, async () => {
  const result = await observeDialogTargetLayout();
  assert.ok(Object.values(result).every(Boolean), JSON.stringify(result));
});
