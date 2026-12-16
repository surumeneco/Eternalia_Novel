import { observeSharedTags } from './selection-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      if (operation !== '共通タグ編集' || input['入力.操作'] !== '共用') {
        throw new Error('Unsupported tag editing operation');
      }
      return observeSharedTags();
    },
  };
}
