import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeSelectedScheduleSave} from './selected-schedule-save-observer.mjs';
test('A-PB04: selected row dates preserve snapshot, revision, independent inputs and failure outcomes',{timeout:120000},async()=>{const result=await observeSelectedScheduleSave();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));});
