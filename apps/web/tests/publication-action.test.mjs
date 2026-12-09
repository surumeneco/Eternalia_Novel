import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshotActionMessages, visibilityActionMessages, individualPublicationActions, publicationDraftAncestry, publicationTargetParents } from '../app/utils/publication-action.ts';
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
    else if(nextVisibility){assert.equal(label,'公開する');assert.equal(result,'公開しました。');assert.match(confirmation,/保存済みの下書き/);assert.match(confirmation,/祖先の公開条件/);}
    else if(isPublic){assert.equal(label,'非公開にする');assert.equal(result,'非公開にしました。');assert.match(confirmation,/公開版と公開開始日時は保持/);}
    else{assert.equal(label,'非公開設定を維持する');assert.equal(result,'非公開設定を維持しました。');assert.match(confirmation,/公開版と公開開始日時は更新しません/);}
  });
}

// Distinct user-visible individual actions, across all actual own-state inputs.
for (const kind of ['word','chapter']) for (const isPublic of [false,true]) for (const hasSnapshot of [false,true]) {
  test(`individual publication actions: ${kind}, public=${isPublic}, snapshot=${hasSnapshot}`,()=>{
    const target={kind,isPublic,published:hasSnapshot?{}:null};
    const expected=isPublic ? {snapshot:true,visibility:true} : !hasSnapshot ? {snapshot:true,visibility:false} : kind==='word' ? {snapshot:true,visibility:true} : {snapshot:false,visibility:true};
    assert.deepEqual(individualPublicationActions(target),expected);
  });
}
test('publication target ancestry uses the saved draft parent; fixed series context excludes the series but retains all domain parents',()=>{
  const series={id:'s',kind:'series',parentId:null,draft:{title:'world'}};
  const a={id:'a',kind:'category',parentId:'s',draft:{title:'old category'}};
  const b={id:'b',kind:'category',parentId:'s',draft:{title:'new category'}};
  const tip={id:'t',kind:'tip',parentId:'b',draft:{title:'tip'},published:{parentId:'a'}};
  const section={id:'i',kind:'tipSection',parentId:'t',draft:{title:'section'}};
  const byId=new Map([series,a,b,tip,section].map(n=>[n.id,n]));
  assert.deepEqual(publicationDraftAncestry(section,byId).map(n=>n.id),['s','b','t','i']);
  assert.deepEqual(publicationTargetParents(section,byId,false).map(n=>n.id),['b','t']);
  assert.deepEqual(publicationTargetParents(section,byId,true).map(n=>n.id),['s','b','t']);
  assert.deepEqual(publicationTargetParents(series,byId,false),[]);
});
