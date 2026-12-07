import test from 'node:test';
import assert from 'node:assert/strict';
import { observeManagementEntryContext } from './management-entry-context-observer.mjs';

test('A-IA02: management entry and catalog breadcrumbs preserve canonical context', {timeout:240000}, async()=>{
  assert.deepEqual(await observeManagementEntryContext(), {
    '出力.祖先':true,
    '出力.現在地':true,
    '出力.所属':true,
    '出力.取得失敗時の名称非露出':true,
    '出力.領域復旧':true,
    '出力.匿名保護':true,
    '出力.狭幅':true,
  });
});
