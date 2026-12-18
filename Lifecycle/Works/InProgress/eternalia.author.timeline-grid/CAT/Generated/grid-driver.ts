import { observeGrid } from './grid-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, string>) {
      if (operation !== '管理表示') throw new Error('Unknown timeline operation');
      return (await observeGrid(input['入力.条件'])).output;
    },
  };
}
