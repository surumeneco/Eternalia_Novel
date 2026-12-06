import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeBatchPublicationLanguage } from './batch-publication-language-observer.mjs';
test('U26: mixed batch publication identifies every actual operation and preserves its target and effect', {timeout:90_000},async()=>{
  const observations=await observeBatchPublicationLanguage();
  assert.ok(Object.values(observations).every(Boolean),JSON.stringify(observations));
});
