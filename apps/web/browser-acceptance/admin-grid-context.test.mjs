import test from 'node:test';
import assert from 'node:assert/strict';
import { observeAdminGridContext } from './admin-grid-context-observer.mjs';

test('A-IA02: all twelve management grids expose correct breadcrumbs and protect context', { timeout: 240000 }, async () => {
  assert.deepEqual(await observeAdminGridContext(), {
    '出力.現在地': '非リンク',
    '出力.祖先': '正規',
    '出力.所属': '一致',
    '出力.取得失敗時の名称': '非露出',
    '出力.再取得': '復旧',
    '出力.匿名': '保護',
    '出力.狭幅': '収まる',
  });
});
