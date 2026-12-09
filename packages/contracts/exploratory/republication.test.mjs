import test from 'node:test';
import assert from 'node:assert/strict';
import * as domain from '../dist/index.js';
import { observeRepublication } from './republication-observer.mjs';
test('PB-18: explicit re-publication uses the current saved version; dates and descendants remain independent',()=>{
  const out=observeRepublication(domain);
  assert.ok(Object.values(out).every(Boolean),JSON.stringify(out));
});
