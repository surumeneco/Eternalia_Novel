import { observeDetail } from './detail-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, string>) {
      if (operation !== '詳細表示') throw new Error('Unknown timeline operation');
      return (await observeDetail(input['入力.条件'])).output;
    },
  };
}
