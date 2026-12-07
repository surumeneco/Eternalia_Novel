import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeOrderEditorFeedback} from './order-editor-feedback-observer.mjs';
test('A-CW01/02: ordinary editor and reorder outcome feedback',{timeout:240000},async()=>{const result=await observeOrderEditorFeedback();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));});
