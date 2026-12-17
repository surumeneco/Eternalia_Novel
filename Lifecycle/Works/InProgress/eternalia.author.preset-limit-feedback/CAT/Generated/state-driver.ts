import { openPresetEdit } from '../../../../../../apps/web/browser-acceptance/preset-limit-feedback-observer.mjs';

export function createDriver() {
  let editor: Awaited<ReturnType<typeof openPresetEdit>>;
  return {
    async prepare(pre: Record<string, number>) { editor = await openPresetEdit(pre['状態.件数']); },
    async observeState() { return { '状態.件数': editor.count() }; },
    async trigger(operation: string, input: Record<string, string>) {
      if (operation !== '行編集') throw new Error('Unknown preset operation');
      return editor.edit(input['入力.操作']);
    },
  };
}
