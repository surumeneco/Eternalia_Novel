import test from 'node:test';
import assert from 'node:assert/strict';
import {observeOAuth} from './oauth-recovery-driver.mjs';
test('A-BE06: invalid and cancelled OAuth browser responses recover safely without issuing a session', {timeout:90000}, async()=>{
  const result=await observeOAuth(); assert.ok(Object.values(result).every(Boolean), JSON.stringify(result));
});
