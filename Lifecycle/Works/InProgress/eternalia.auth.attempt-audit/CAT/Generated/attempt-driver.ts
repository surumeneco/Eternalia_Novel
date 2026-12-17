import { observeAuthAttempt } from '../../../../../../apps/api/http-acceptance/auth-attempt-audit-observer.mjs';

function encode(text: string) {
  return ['string', Array.from(text, ch => ch.codePointAt(0))];
}

function scenarioFor(trigger: string, input: Record<string, [string, unknown]>) {
  if (trigger === '認証開始') {
    const [type, configured] = input['入力.設定済']!;
    if (type === 'boolean' && typeof configured === 'boolean') return configured ? '設定済開始' : '未設定開始';
  } else if (trigger === '認証完了') {
    const [type, points] = input['入力.応答']!;
    if (type === 'string' && Array.isArray(points)) return String.fromCodePoint(...points);
  }
  throw new Error('Unrecognized authentication request');
}

export function createDriver() {
  return {
    semanticValueTransport: 'cat-exact-values/v2',
    actionTransport: 'cat-driver-actions/v1',
    async prepare() {},
    async observeState() { return {}; },
    async triggerExecuted(_operations: string[], trigger: string, input: Record<string, [string, unknown]>) {
      const { destination, issued, records } = await observeAuthAttempt(scenarioFor(trigger, input));
      return {
        output: { '出力.遷移先': encode(destination), '出力.発行': ['boolean', issued] },
        observations: {},
        actions: records.map((record: string) => ({ id: '作用.認証記録', target: '標準出力', value: encode(record) })),
      };
    },
  };
}
