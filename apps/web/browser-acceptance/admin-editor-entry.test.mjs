import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeEditorEntry } from './admin-editor-entry-observer.mjs';

test('A-BE01: canonical edit admission is author-only, scope-bound, and excludes unrelated SSR content', {timeout:120000}, async()=>{
  assert.deepEqual(await observeEditorEntry(), {
    '出力.正規HTTP':200,'出力.正規応答':'admitted','出力.異系列応答':'denied','出力.異種応答':'denied',
    '出力.不存在応答':'denied','出力.削除応答':'denied','出力.匿名HTTP':401,'出力.非作者HTTP':401,
    '出力.キャッシュ制御':'no-store','出力.正規種別数':12,'出力.SSR非対象本文':false,
  });
});
