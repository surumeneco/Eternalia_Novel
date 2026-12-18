import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localizeApiError, localizeMutationError } from '../app/utils/api-error-localization.ts';
import { translateUiMessage } from '../app/composables/useUiLocale.ts';

const tr = lang => key => translateUiMessage(key,lang);
const failure=(statusCode,message,code)=>({statusCode,data:{statusCode,message,...(code?{code}:{})}});
test('AC-59: Japanese preserves detailed server error strings and arrays',()=>{
  assert.equal(localizeApiError(failure(400,'名前が不正です。'),'ja',tr('ja'),'fallback'),'名前が不正です。');
  assert.equal(localizeApiError(failure(400,['Aが必要です。','Bが不正です。']),'ja',tr('ja'),'fallback'),'Aが必要です。 / Bが不正です。');
  assert.equal(localizeApiError(failure(409,'  '),'ja',tr('ja'),'fallback'),'fallback');
  assert.equal(localizeApiError({},'ja',tr('ja'),'fallback'),'fallback');
});
test('AC-59: English maps known HTTP status and code without Japanese leakage',()=>{
  for(const code of [400,401,403,404,409]){
    const result=localizeApiError(failure(code,'日本語の内部エラー'),'en',tr('en'),'fallback');
    assert.ok(/^[\x20-\x7e]+$/.test(result),String(code));
    assert.ok(result.includes(' '));
    assert.notEqual(result,'日本語の内部エラー');
  }
  assert.equal(localizeApiError(failure(409,'既に登録済み','duplicate-spelling'),'en',tr('en'),'fallback'),
    translateUiMessage('apiErrorDuplicateSpelling','en'));
  assert.equal(localizeApiError(failure(500,'サーバーの内部例外'),'en',tr('en'),'fallback'),'fallback');
  assert.equal(localizeApiError(new Error('ネットワーク障害'),'en',tr('en'),'fallback'),'fallback');
});
test('AC-59: unsupported language follows Japanese fallback without mutation',()=>{
  const err=failure(409,'変更が競合しています。');
  const before=JSON.stringify(err);
  assert.equal(localizeApiError(err,'other',tr('ja'),'fallback'),'変更が競合しています。');
  assert.equal(JSON.stringify(err),before);
});


test('A-CW02: mutation uncertainty differs from rejection and conflict in both locales',()=>{
  for (const lang of ['ja','en']) {
    const t=tr(lang), rejected=t('studioSaveError'), unknown=t('apiMutationResultUnknown');
    const translate=e=>localizeMutationError(e,lang,t,rejected,unknown);
    for (const error of [new Error('network unavailable'),undefined,failure(408,'timeout'),failure(500,'internal'),failure(503,'internal')]) {
      assert.equal(translate(error),unknown);
    }
    for (const [code,key] of [[400,'apiErrorInvalid'],[401,'apiErrorUnauthenticated'],[403,'apiErrorForbidden'],[404,'apiErrorNotFound'],[409,'apiErrorConflict']]) {
      assert.equal(translate({statusCode:code}),t(key));
    }
    assert.equal(translate({statusCode:422}),rejected);
    assert.equal(translate(failure(409,'メモが他の編集により更新されました。')),lang==='ja'?'メモが他の編集により更新されました。':t('apiErrorConflict'));
  }
  assert.match(tr('ja')('memoSaveResultUnknown'),/保存結果を確認できませんでした/);
  assert.match(tr('en')('memoSaveResultUnknown'),/could not be confirmed/);
});

test('N29: only known author reasons and matching statuses select a translated rejection',()=>{
  const translate=(status,code)=>localizeMutationError(failure(status,'内部用の文言',code),'en',tr('en'),'rejected','unknown');
  assert.equal(translate(400,'master-name-required'),'Enter a name.');
  assert.equal(translate(400,'master-name-limit'),'Use no more than 100 characters for the name.');
  assert.equal(translate(400,'preset-title-required'),'Enter a section name for each preset.');
  assert.equal(translate(400,'preset-count-limit'),'Use no more than 30 preset sections.');
  assert.match(translate(400,'word-class-invalid'),/part of speech/);
  assert.equal(translate(400,'word-class-unpublished'),'A part of speech used by this word is missing from the published language. Publish the language changes first.');
  assert.match(translate(409,'tag-delete-blocked'),/deleting/);
  for(const code of ['constructor','__proto__','not-a-known-code','tag-delete-blocked']){
    assert.equal(translate(400,code),tr('en')('apiErrorInvalid'));
  }
  assert.equal(translate(500,'preset-title-required'),'unknown');
  assert.equal(translate(408,'master-name-limit'),'unknown');
});
