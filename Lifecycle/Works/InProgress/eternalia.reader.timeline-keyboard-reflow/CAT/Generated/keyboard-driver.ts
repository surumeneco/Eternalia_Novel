import { observeKeyboard } from './keyboard-observer.mjs';

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation: string, input: Record<string, unknown>) {
      const action = input['入力.操作'];
      if (operation !== '焦点移動' || (action !== '候補移動' && action !== 'リンク移動')) {
        throw new Error('Unsupported timeline movement');
      }
      return observeKeyboard(action);
    },
  };
}
