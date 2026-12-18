// Deterministically generated from a symbolic CAT v2 model and explicit test vectors.
// Based on confirmed CAT specification; implementation still requires testing.
import {describe,it,expect} from 'vitest'
import {createDriver} from "./duplicate-handoff-driver.mjs"
import {isDeepStrictEqual} from 'node:util'

function sameCATSet(observed: unknown, expected: unknown): boolean {
  if (!Array.isArray(observed) || !Array.isArray(expected) || observed.length !== expected.length) return false;
  const hasDuplicate = (items: unknown[]) => items.some((item,index) => items.slice(index+1).some(other => isDeepStrictEqual(item,other)));
  if (hasDuplicate(observed) || hasDuplicate(expected)) return false;
  const used = new Set<number>();
  for (const item of observed) {
    const i = expected.findIndex((candidate,index) => !used.has(index) && isDeepStrictEqual(item, candidate));
    if (i < 0) return false;
    used.add(i);
  }
  return true;
}
function equalCATValue(id: string, observed: unknown, expected: unknown, setFields: string[]): boolean {
  if (setFields.includes(id) && Array.isArray(observed) && Array.isArray(expected)) return sameCATSet(observed,expected);
  return isDeepStrictEqual(observed,expected);
}
function accept(after: Record<string,unknown>, output: Record<string,unknown>, alternatives: Array<{state:Record<string,unknown>,output:Record<string,unknown>}>, declared: string[], stateSetFields: string[], outputSetFields: string[]): boolean {
  return alternatives.some(expected => declared.every(id => Object.prototype.hasOwnProperty.call(after,id) && equalCATValue(id,after[id],expected.state[id],stateSetFields)) && Object.keys(output).length === Object.keys(expected.output).length && Object.keys(output).every(id => Object.prototype.hasOwnProperty.call(expected.output,id) && equalCATValue(id,output[id],expected.output[id],outputSetFields)));
}

describe("eternalia.dictionary.duplicate-editor-handoff CAT symbolic contract", () => {
  it("case.rename.nonmeaning-changed", async () => {
    // TCE: rename.nonmeaning-changed
    const driver = createDriver()
    const pre = {} as Record<string,unknown>
    const input = {"入力.条件":"意味外変更","入力.経路":"改名"} as Record<string,unknown>
    await driver.prepare(structuredClone(pre), structuredClone(input))
    const before = await driver.observeState()
    for (const id of []) { expect(equalCATValue(id,before[id],pre[id],[])).toBe(true); }
    expect((driver as {outputOperationTransport?: string}).outputOperationTransport).toBe("js-driver-provide/v1")
    expect(typeof (driver as {triggerProvidedOperation?: unknown}).triggerProvidedOperation).toBe("function")
    const output = await (driver as {triggerProvidedOperation:(operation: string, trigger: string, input: Record<string,unknown>) => Promise<Record<string,unknown>>}).triggerProvidedOperation("handoff-result","同綴拒否",input)
    const after = await driver.observeState()
    const allowed = [{"output":{"出力.元入力保持":true,"出力.失敗表示":true,"出力.意味内容一致":false,"出力.成功表示":false,"出力.画面":"元入力","出力.追加書込なし":true},"state":{}}] as Array<{state:Record<string,unknown>,output:Record<string,unknown>}> 
    expect(accept(after, output, allowed, [], [], [])).toBe(true)
  })
})
