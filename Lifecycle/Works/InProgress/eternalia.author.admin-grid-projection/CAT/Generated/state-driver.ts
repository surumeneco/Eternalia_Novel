import { observeAdminGridProjection } from '../../../../../../apps/web/browser-acceptance/admin-grid-projection-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '一覧取得') throw new Error('Unexpected request');
      return observeAdminGridProjection(input['入力.要求']);
    },
  };
}
