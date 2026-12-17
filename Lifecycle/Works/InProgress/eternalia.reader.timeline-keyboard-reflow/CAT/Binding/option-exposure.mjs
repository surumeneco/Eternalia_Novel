import assert from 'node:assert/strict';
import test from 'node:test';
import { measureKeyboard } from '../Generated/keyboard-observer.mjs';

test('focus.option.exposure', { timeout: 180000 }, async () => {
  const samples = await measureKeyboard('候補移動', { extended: true });
  assert.deepEqual(samples.map(s => s.width), [320, 390, 768, 1280]);
  for (const { width, rows } of samples) {
    assert.equal(rows.length, 23);
    for (const row of rows) {
      assert.equal(row.focus, '基準入力');
      assert.equal(row.id, row.expectedId);
      assert.ok(row.match && row.retained && row.visible, JSON.stringify({ width, ...row }));
    }
  }
});
