import { observeManagement } from './management-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, string>) {
      if (operation !== '系列管理') throw new Error('Unknown management action');
      return observeManagement(input['入力.操作']);
    },
  };
}
