import { observeReturn } from './return-observer.mjs';
export function createDriver(){
  return {
    async prepare(_state:Record<string,unknown>,_input:Record<string,unknown>){},
    async observeState():Promise<Record<string,unknown>>{return {};},
    async trigger(_operation:string,input:Record<string,unknown>){
      return await observeReturn(String(input['入力.操作']),input['入力.取得成功']===true);
    },
  };
}
