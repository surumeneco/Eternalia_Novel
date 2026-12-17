import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observePresetLimitFeedback } from './preset-limit-feedback-observer.mjs';

test('A-CW05: preset limit feedback appears, clears and returns without discarding input', {timeout:180000}, async()=>{
  const result=await observePresetLimitFeedback();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
