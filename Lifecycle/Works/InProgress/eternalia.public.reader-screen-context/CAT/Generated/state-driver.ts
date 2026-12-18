import { observeReaderScreenContext } from '../../../../../../apps/web/browser-acceptance/reader-screen-context-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '公開資料を開く') throw new Error('Unexpected request');
      return observeReaderScreenContext(input['入力.要求']);
    },
  };
}
