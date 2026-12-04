import { observeScope } from './scope-observer.mjs';
export function createDriver(){return {async prepare(_state:Record<string,unknown>,_input:Record<string,unknown>){},async observeState():Promise<Record<string,unknown>>{return {};},async trigger(_operation:string,input:Record<string,unknown>){return await observeScope(String(input['入力.シリーズ']));}};}
