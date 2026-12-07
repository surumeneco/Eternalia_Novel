import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeMasterFixedCreate } from './master-fixed-create-observer.mjs';
test('A-MT05: fixed master creation row remains available while creating entries and preserves other unsaved edits',{timeout:120000},async()=>{
  const result=await observeMasterFixedCreate(); assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
