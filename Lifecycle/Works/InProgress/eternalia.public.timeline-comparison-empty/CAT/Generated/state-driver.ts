import { observeTimelineComparisonEmpty } from '../../../../../../apps/web/browser-acceptance/timeline-comparison-empty-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '年表表示') throw new Error('Unknown timeline operation');
      return observeTimelineComparisonEmpty(input['入力.表示条件']);
    },
  };
}
