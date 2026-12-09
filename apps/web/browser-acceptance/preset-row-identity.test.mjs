import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observePresetRowIdentity } from './preset-row-identity-observer.mjs';

test('A-LC05: preset edits retain row identity, focus and persisted values', {timeout:120000}, async()=>{
  const result=await observePresetRowIdentity();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
