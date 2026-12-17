import { observeSharedTags } from './selection-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, string>) {
      if (operation !== 'タグ編集') throw new Error('Unknown tag operation');
      return observeSharedTags(input['入力.編集先'], input['入力.操作']);
    },
  };
}
