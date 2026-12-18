import test from 'node:test';
import assert from 'node:assert/strict';
import { observeManagementTableActions } from './management-table-actions-observer.mjs';

test('A-DS03/04/06: management tables and action roles retain input semantics', {timeout:360000}, async()=>{
  assert.deepEqual(await observeManagementTableActions(), {
    '出力.表の外観統一':true,
    '出力.表内スクロールと操作':true,
    '出力.追加操作面統一':true,
    '出力.操作階層と状態':true,
    '出力.対象と入力維持':true,
  });
});
