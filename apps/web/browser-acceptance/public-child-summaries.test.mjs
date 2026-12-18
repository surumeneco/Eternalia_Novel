import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observePublicChildSummaries } from './public-child-summaries-observer.mjs';
test('PB-19: public child summaries use independent public dates and omit unavailable data',{timeout:240000},async()=>{
  const result=await observePublicChildSummaries();
  assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
