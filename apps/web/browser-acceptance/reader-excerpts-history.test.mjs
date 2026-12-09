import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeReaderExcerptsHistory} from './reader-excerpts-history-observer.mjs';
test('A-CW06/R22: reader excerpts preserve graphemes and search conditions survive return',{timeout:240000},async()=>{const result=await observeReaderExcerptsHistory();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));});
