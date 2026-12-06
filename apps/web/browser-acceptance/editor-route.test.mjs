import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeEditorRoute } from './editor-route-observer.mjs';
test('U20/A01: canonical editors retire the generic route and preserve logout',{timeout:180_000},async()=>{
  const observed=await observeEditorRoute();assert.ok(Object.values(observed).every(Boolean),JSON.stringify(observed));
});
