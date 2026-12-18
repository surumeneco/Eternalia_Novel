import { execFileSync } from 'node:child_process'
const source = new URL('../../../../../../apps/web/app/utils/dictionary-order.ts', import.meta.url).href;

// Actual registered alphabet in reverse codepoint order; the vector indexes
// select real registered glyphs, not a synthetic observed comparator result.
export function createDriver() {
  return {
    async prepare(_state: Record<string, unknown>, _input: Record<string, unknown>) {},
    async observeState(): Promise<Record<string, unknown>> { return {} },
    async trigger(_operation: string, input: Record<string, unknown>): Promise<Record<string, unknown>> {
      const alphabet = Array.from({length:120}, (_, index) => ({glyph:String.fromCodePoint(0xE077-index)}));
      const left = Number(input['入力.左文字順位']);
      const right = Number(input['入力.右文字順位']);
      // Node's native TS stripping executes the exact product module, without
      // needing the unrelated Nuxt-generated tsconfig to transform it.
      const inputArgs = [{id:'same',content:{title:alphabet[left]!.glyph}}, {id:'same',content:{title:alphabet[right]!.glyph}}, alphabet];
      const script = `import {readFileSync} from 'node:fs'; import {compareDictionaryWordSpelling} from ${JSON.stringify(source)}; const args = JSON.parse(readFileSync(0,'utf8')); console.log(compareDictionaryWordSpelling(...args));`;
      const result = Number(execFileSync(process.execPath,['--experimental-strip-types','--input-type=module','-e',script],{input:JSON.stringify(inputArgs),encoding:'utf8'}).trim());
      if (!Number.isFinite(result)) throw new Error('invalid actual comparator output');
      return {'出力.文字順':result<0?'左前':result>0?'右前':'同順位'};
    },
  };
}
