import assert from 'node:assert/strict';
import { observePublication } from '../../../../../../apps/web/browser-acceptance/row-buffer-driver.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(name, input) {
      assert.equal(name,'行別日時保存');
      return observePublication(input['入力.保存先']);
    },
  };
}
