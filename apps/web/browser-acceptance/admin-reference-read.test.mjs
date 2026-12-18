import test from 'node:test';
import assert from 'node:assert/strict';
import { observeAdminReferenceRead } from './admin-reference-read-observer.mjs';
test('A-BE01: scoped reference search and detail preserves editor input',{timeout:120000},async()=>{const observed=await observeAdminReferenceRead();assert.ok(Object.values(observed).every(Boolean),JSON.stringify(observed))});
