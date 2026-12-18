import test from 'node:test';
import assert from 'node:assert/strict';
import { observeReaderLanguageFollowing } from './reader-language-following-observer.mjs';
test('reader language compares characters and opens only the selected following relation',{timeout:360000},async()=>{
  const observed=await observeReaderLanguageFollowing();
  for(const [key,value] of Object.entries(observed))assert.equal(value,true,key);
});
