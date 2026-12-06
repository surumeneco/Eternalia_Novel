import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshotActionMessages } from '../app/utils/publication-action.ts';
import { translateUiMessage } from '../app/composables/useUiLocale.ts';

// Exhaust the actual inputs to snapshot publication (not reader visibility).
for (const kind of ['word', 'chapter']) for (const isPublic of [false, true]) for (const hasSnapshot of [false, true]) {
  test(`snapshot action: ${kind}, public=${isPublic}, snapshot=${hasSnapshot}`, () => {
    const target = { kind, isPublic, published: hasSnapshot ? {} : null };
    const messages = snapshotActionMessages(target);
    const expected = kind === 'word' && !isPublic
      ? ['非公開のまま反映する', 'Apply changes without making public', '非公開のまま反映しました。']
      : isPublic && hasSnapshot
        ? ['公開に反映する', 'Apply changes', '公開に反映しました。']
        : ['公開する', 'Publish', '公開しました。'];
    assert.deepEqual([translateUiMessage(messages.label, 'ja'), translateUiMessage(messages.label, 'en'), translateUiMessage(messages.success, 'ja')], expected);
    assert.ok(translateUiMessage(messages.confirmation, 'ja').includes('未保存の変更は含みません'));
    if (kind === 'word' && !isPublic) assert.match(translateUiMessage(messages.confirmation, 'ja'), /非公開のまま/);
    else assert.match(translateUiMessage(messages.confirmation, 'ja'), /祖先の公開条件/);
  });
}
