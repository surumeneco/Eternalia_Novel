import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeReaderRoute } from './reader-route-observer.mjs';
test('U20/R23: canonical public routes, creation and jump recovery',{timeout:240_000},async()=>{
  const observed=await observeReaderRoute();assert.ok(Object.values(observed).every(Boolean),JSON.stringify(observed));
});
