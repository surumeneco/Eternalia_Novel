import { observePublicationGrid } from '../../../../../../apps/web/browser-acceptance/publication-grid-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '公開管理操作') throw new Error('Unknown publication command');
      return observePublicationGrid(input['入力.操作']);
    },
  };
}
