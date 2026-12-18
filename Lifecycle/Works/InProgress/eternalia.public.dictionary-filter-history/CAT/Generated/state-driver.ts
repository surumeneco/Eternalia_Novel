import { observeDictionaryFilterHistory } from '../../../../../../apps/web/browser-acceptance/dictionary-filter-history-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '単語一覧表示') throw new Error('Unknown navigation');
      return observeDictionaryFilterHistory(input['入力.操作']);
    },
  };
}
