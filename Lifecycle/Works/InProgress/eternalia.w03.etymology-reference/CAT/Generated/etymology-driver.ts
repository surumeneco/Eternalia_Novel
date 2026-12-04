import { newLibrary, createNode, editNode, publishNode, setVisibility, toReader } from '../../../../../../packages/contracts/src/novel';
const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(_operation: string, input: Record<string, unknown>) {
      const now=Date.UTC(2026,11,4), series=id(1), own=id(2), lang=id(3), source=id(4), target=id(5), pos=id(6), meaning=id(7), origin=id(8);
      const state=input['入力.参照状態'];
      const saved=String(input['入力.公開元表記']), current=String(input['入力.参照先公開綴り']), note=String(input['入力.語源上の意味']);
      let library=newLibrary();
      const add=(i:string, kind: Parameters<typeof createNode>[1]['kind'], parentId:string|null,title:string,details:Record<string,string>={})=>{
        library=createNode(library,{id:i,kind,parentId,content:{title,body:'',details},now});
      };
      add(series,'series',null,'world'); add(own,'language',series,'own',{wordClasses:JSON.stringify([{id:pos,name:'noun',description:''}])}); add(lang,'language',series,'target');
      add(target,'word',lang,saved);
      for(const i of [series,own,lang])library=publishNode(library,i,1,now);
      if(state!=='未公開')library=publishNode(library,target,1,now);
      add(source,'word',own,'source',{meanings:JSON.stringify([{id:meaning,partOfSpeechId:pos,definition:'meaning',etymologies:[{id:origin,languageId:lang,wordId:target,note}]}])});
      library=publishNode(library,source,1,now);
      library=editNode(library,target,1,{title:current,body:'never expose this draft',details:{}},now+1);
      if(state!=='未公開')library=publishNode(library,target,2,now+2);
      if(state==='自身非公開')library=setVisibility(library,target,2,false,null,now+3);
      if(state==='祖先非公開')library=setVisibility(library,lang,1,false,null,now+3);
      if(state==='予約待ち')library=setVisibility(library,target,2,true,now+100000,now+3);
      if(state==='不存在')library={nodes:library.nodes.filter(n=>n.id!==target)};
      const result=toReader(library,source,now+4);
      const projected=JSON.parse(result?.content.details.meanings??'[]')[0]?.etymologies[0];
      return {'出力.表示綴り':projected?.wordTitle??'', '出力.語源上の意味':projected?.note??'', '出力.同一参照語ID':projected?.wordId===target,'出力.語源ID保持':projected?.id===origin,'出力.参照先取得可':toReader(library,target,now+4)!==null};
    },
  };
}
