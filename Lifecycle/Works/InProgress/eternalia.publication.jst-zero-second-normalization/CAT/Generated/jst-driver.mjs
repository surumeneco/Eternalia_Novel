import { createRequire } from 'node:module';
const { parseJstLocalDateTime } = createRequire(import.meta.url)('../../../../../../apps/web/app/utils/jst-publication-time.ts');
export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(name, input) {
      if (name !== '秒ゼロ日時入力') throw new Error('Unexpected trigger');
      const minutes = input['入力.日時分'];
      const local = new Date(minutes * 60000 + 9 * 3600000).toISOString().slice(0, 19);
      if (!local.endsWith(':00')) throw new Error('Invalid fixture, explicit zero seconds required');
      return { '出力.UTCミリ秒': parseJstLocalDateTime(local) };
    }
  };
}
