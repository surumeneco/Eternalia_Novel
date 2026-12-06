import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshotActionMessages, visibilityActionMessages } from '../app/utils/publication-action.ts';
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

// Visibility settings preserve a snapshot unless they explicitly republish a saved draft.
for (const isPublic of [false,true]) for (const hasSnapshot of [false,true]) for (const nextVisibility of [false,true]) {
  test(`visibility action: public=${isPublic}, snapshot=${hasSnapshot}, requested=${nextVisibility}`,()=>{
    const target={isPublic,published:hasSnapshot?{}:null};
    const action=visibilityActionMessages(target,nextVisibility);
    const label=translateUiMessage(action.label,'ja'),confirmation=translateUiMessage(action.confirmation,'ja');
    const result=action.success===null?null:translateUiMessage(action.success,'ja');
    if(nextVisibility&&!hasSnapshot){assert.equal(result,null);assert.match(confirmation,/公開版がない/);}
    else if(nextVisibility&&isPublic){assert.equal(label,'公開設定を維持する');assert.equal(result,'公開設定を維持しました。');assert.match(confirmation,/公開版は更新しません/);}
    else if(nextVisibility){assert.equal(label,'公開設定を公開にする');assert.equal(result,'公開しました。');assert.match(confirmation,/保存済みの下書き/);assert.match(confirmation,/祖先の公開条件/);}
    else if(isPublic){assert.equal(label,'非公開にする');assert.equal(result,'非公開にしました。');assert.match(confirmation,/公開版と公開開始日時は保持/);}
    else{assert.equal(label,'非公開設定を維持する');assert.equal(result,'非公開設定を維持しました。');assert.match(confirmation,/公開版と公開開始日時は更新しません/);}
  });
}
