import { observeAdminSeriesContextRead } from '../../../../../../apps/web/browser-acceptance/admin-series-context-read-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '管理先を開く') throw new Error('Unexpected request');
      return observeAdminSeriesContextRead(input['入力.要求']);
    },
  };
}
