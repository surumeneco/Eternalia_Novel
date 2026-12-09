import test from 'node:test';
import assert from 'node:assert/strict';
import { observeFormControlConsistency } from './form-control-consistency-observer.mjs';

test('A-DS02/05: common native form controls retain appearance and input semantics', {timeout:360000}, async()=>{
  assert.deepEqual(await observeFormControlConsistency(), {
    '出力.同役割の枠と余白':true,
    '出力.入力境界の視認性':true,
    '出力.ラベル間隔':true,
    '出力.狭幅収容':true,
    '出力.入力状態維持':true,
  });
});
