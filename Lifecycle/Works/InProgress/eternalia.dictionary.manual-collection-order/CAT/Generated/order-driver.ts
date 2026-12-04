import { observeEditorOrder } from './editor-observer.mjs';
export function createDriver(){
 return {
  async prepare(_state:Record<string,unknown>,_input:Record<string,unknown>) {},
  async observeState(){return {};},
  async trigger(operation:string,input:Record<string,unknown>){
    if(operation!=='行移動')throw Error('unexpected trigger');
    return (await observeEditorOrder(input['入力.対象'],input['入力.位置'],input['入力.末尾位置'],input['入力.方向'])).output;
  },
 };
}
