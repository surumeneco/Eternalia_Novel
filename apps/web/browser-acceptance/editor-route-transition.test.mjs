import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeEditorRouteTransition } from './editor-route-transition-observer.mjs';

test('R-06: setting editor opened at a section never exposes the outgoing editor and saves only its own draft',{timeout:120000},async()=>{
  assert.deepEqual(await observeEditorRouteTransition(),{
    '出力.遷移中旧フォーム数':0,'出力.保存要求数':1,'出力.保存対象一致':true,
    '出力.送信本文':'独立して編集した本文','出力.保存HTTP':200,
    '出力.永続本文':'独立して編集した本文','出力.親不変':true,'出力.公開版不変':true,
  });
});
