import test from 'node:test';
import assert from 'node:assert/strict';
import { observeReaderScreenContext } from './reader-screen-context-observer.mjs';
test('reader screens retrieve only the required public context',{timeout:360000},async()=>{
  const observed=await observeReaderScreenContext();
  assert.equal(observed['出力.画面取得件数'],17);
  for(const [key,value] of Object.entries(observed))if(key!=='出力.画面取得件数')assert.equal(value,true,key);
});
