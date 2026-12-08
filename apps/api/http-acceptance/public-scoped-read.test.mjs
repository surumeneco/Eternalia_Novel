import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observePublicScopedRead } from './public-scoped-read-observer.mjs';

test('A-BE02: public reads preserve responses and limit PostgreSQL result scope',{timeout:180000},async()=>{
  assert.deepEqual(await observePublicScopedRead(),{"出力.公開応答一致": true, "出力.実効公開境界": true, "出力.公開参照一致": true, "出力.個別取得範囲": true, "出力.祖先取得範囲": true, "出力.シリーズ取得範囲": true, "出力.新着取得範囲": true, "出力.ツリー取得範囲": true, "出力.下書き列取得数": 0});
});
