import assert from 'node:assert/strict';
import { observeOAuth } from '../../../../../../apps/web/browser-acceptance/oauth-recovery-driver.mjs';
export function createDriver() { return { async prepare() {}, async observeState() { return {}; }, async trigger(name) { assert.equal(name, '認可失敗'); return observeOAuth(); } }; }
