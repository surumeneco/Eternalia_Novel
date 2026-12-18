import { observeHome } from './timeline-home-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, string>) {
      if (operation !== '管理一覧移動') throw new Error('Unknown navigation');
      return observeHome(input['入力.操作']);
    },
  };
}
