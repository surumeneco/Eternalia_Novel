import assert from 'node:assert/strict';
import { observePublication } from '../../../../../../apps/web/browser-acceptance/row-buffer-driver.mjs';
export function createDriver() { return { async prepare() {}, async observeState() { return {}; }, async trigger(name) { assert.equal(name, '別行保存'); return observePublication(); } }; }
