import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeCollectionLimitFeedback} from './collection-limit-feedback-observer.mjs';
test('A-CW05: dictionary collection limits are explained and clear when capacity returns',{timeout:240000},async()=>{const result=await observeCollectionLimitFeedback();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));});
