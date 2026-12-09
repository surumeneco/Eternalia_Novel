import {observeCutover} from './cutover-observer.mjs';
export function createDriver(){return {async prepare(_state:Record<string,unknown>,_input:Record<string,unknown>){},async observeState():Promise<Record<string,unknown>>{return {};},async trigger(){return await observeCutover();}};}
