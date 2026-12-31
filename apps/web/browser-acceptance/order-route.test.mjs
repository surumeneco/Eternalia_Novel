import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeOrderRoute } from './order-route-observer.mjs';
test('A-IA05: grid ordering covers all ten manual-order kinds and retires standalone routes',{timeout:180_000},async()=>{
  const observed=await observeOrderRoute();assert.ok(Object.values(observed).every(Boolean),JSON.stringify(observed));
});
