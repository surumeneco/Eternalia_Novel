import { observeFormControlConsistency } from '../../../../../../apps/web/browser-acceptance/form-control-consistency-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '必須欄編集') throw new Error('Unknown input command');
      return observeFormControlConsistency(input['入力.操作']);
    },
  };
}
