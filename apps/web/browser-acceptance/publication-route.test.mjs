import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observePublicationRoute } from './publication-route-observer.mjs';
test('A-IA04/06 A-PB08: publication management is exclusively series-scoped and old route is absent', {timeout:120_000},async()=>{
  const result=await observePublicationRoute();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
