import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observePublicationTargets } from './publication-targets-observer.mjs';
test('U26: all publication target kinds show their required saved-draft ancestry and only distinct actions', {timeout:240_000},async()=>{
  const result=await observePublicationTargets();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
