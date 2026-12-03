import test from 'node:test';
import assert from 'node:assert/strict';
import {observeMaster,observePublication} from './row-buffer-driver.mjs';
test('A-MT01/02: saving a master row preserves other unsaved inputs', {timeout:90000}, async()=>{
  const result=await observeMaster();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
test('A-PB05: saving a schedule preserves another unsaved schedule', {timeout:90000}, async()=>{
  const result=await observePublication();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
