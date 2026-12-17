import { observeGridFilters } from '../../../../../../apps/web/browser-acceptance/admin-grid-filters-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '絞込変更') throw new Error('Unknown grid command');
      return observeGridFilters(input);
    },
  };
}
