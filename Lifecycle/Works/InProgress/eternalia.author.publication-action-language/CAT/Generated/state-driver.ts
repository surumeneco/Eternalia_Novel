import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { translateUiMessage, type UiMessageKey } from '../../../../../../apps/web/app/composables/useUiLocale';
export function createDriver() {
  return { async prepare() {}, async observeState() { return {}; }, async trigger(_trigger: string, input: Record<string, unknown>) {
    const path = resolve('apps/web/app/utils/publication-action.ts');
    const editor = readFileSync(resolve('apps/web/app/components/AuthorNodeEditor.vue'), 'utf8');
    const grid = readFileSync(resolve('apps/web/app/components/AdminPublicationPage.vue'), 'utf8');
    let label: string;
    if (existsSync(path) && editor.includes('snapshotActionLabel(selected)') && grid.includes('snapshotActionLabel(node)')) {
      const { snapshotActionLabel } = await import(/* @vite-ignore */ path);
      label = translateUiMessage(snapshotActionLabel({ kind: input['入力.単語'] ? 'word' : 'chapter', isPublic: input['入力.公開設定'], published: input['入力.公開版'] ? {} : null }), 'ja');
    } else {
      const match = editor.match(/@click="updateOwnPublication\('snapshot'\)">\{\{ t\('([^']+)'\) \}\}/);
      if (!match) throw new Error('Unable to observe the editor snapshot action');
      label = translateUiMessage(match[1] as UiMessageKey, 'ja');
    }
    return { '出力.操作語': label };
  } };
}
