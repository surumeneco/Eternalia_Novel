import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeEditorContext } from './admin-editor-context-observer.mjs';

test('A-BE01: author editor contexts return only necessary draft and metadata in all canonical scopes',{timeout:180000},async()=>{
  assert.deepEqual(await observeEditorContext(),{"出力.正規編集数": 12, "出力.正規作成数": 11, "出力.必要な下書きのみ": true, "出力.必要な文脈のみ": true, "出力.公開情報と改訂": true, "出力.境界拒否": true, "出力.非作者拒否": true, "出力.キャッシュ時刻": true, "出力.画面全件取得数": 0, "出力.画面入力一致": true});
});
