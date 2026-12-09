import { createNode, editNode, publishNode, newLibrary } from '../../../../../../packages/contracts/src/novel';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const content = (title: string) => ({ title, body: '本文', details: {} });
export function createDriver() {
  return { async prepare() {}, async observeState() { return {}; },
    async trigger(_event: string, input: Record<string, unknown>) {
      const now = input['入力.保存時刻'] as number;
      const publishedAt = input['入力.既存公開版更新時刻'] as number;
      let library = newLibrary();
      const kinds = ['series','volume','part','chapter'] as const;
      for (let i=0; i<kinds.length; i++) library = createNode(library,{id:id(i+1),kind:kinds[i]!,parentId:i===0?null:id(i),content:content(kinds[i]!),now:0});
      library = publishNode(library,id(4),1,publishedAt);
      const result = editNode(library,id(4),1,content('第二稿'),now).nodes.find(n=>n.id===id(4))!;
      return {'出力.下書き更新日時':result.draftUpdatedAt,'出力.公開版更新日時':result.published?.publishedAt};
    }
  };
}
