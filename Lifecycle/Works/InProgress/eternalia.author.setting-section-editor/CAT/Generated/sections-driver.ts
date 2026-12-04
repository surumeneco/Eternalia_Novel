import {observeSections} from './sections-observer.mjs';
export function createDriver(){return {async prepare(_state:Record<string,unknown>,_input:Record<string,unknown>){},async observeState():Promise<Record<string,unknown>>{return {};},async trigger(_operation:string,input:Record<string,unknown>){return (await observeSections(String(input['入力.条件']))).output;}};}
