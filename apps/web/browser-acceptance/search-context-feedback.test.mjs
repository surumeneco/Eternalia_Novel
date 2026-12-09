import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeSearchContextFeedback} from './search-context-feedback-observer.mjs';
test('R22: public search locks scope, distinguishes search states and retries',{timeout:240000},async()=>{const result=await observeSearchContextFeedback();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));});
