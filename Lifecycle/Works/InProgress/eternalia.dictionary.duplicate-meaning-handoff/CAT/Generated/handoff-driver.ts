import { isDeepStrictEqual } from 'node:util';
import { execFileSync } from 'node:child_process';
const source = new URL('../../../../../../packages/contracts/src/word-meanings.ts', import.meta.url).href;
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const meaning = (n:number, pos:number) => ({id:uid(n),partOfSpeechId:uid(pos),definition:`meaning ${n}`,etymologies:[{id:uid(n+1000),languageId:uid(900),wordId:uid(901),note:`origin ${n}`}]});
export function createDriver() {
  return {
    async prepare(_state:Record<string,unknown>, _input:Record<string,unknown>) {},
    async observeState():Promise<Record<string,unknown>> {return {};},
    async trigger(_operation:string, input:Record<string,unknown>):Promise<Record<string,unknown>> {
      const existing=Array.from({length:Number(input['入力.既存件数'])},(_,i)=>meaning(i+1, 100+(i%2)));
      const incoming=Array.from({length:Number(input['入力.追加件数'])},(_,i)=>meaning(i+31,100+(i%3)));
      const script=`import {readFileSync} from 'node:fs'; import {appendDuplicateWordMeaning} from ${JSON.stringify(source)}; const [raw,incoming]=JSON.parse(readFileSync(0,'utf8')); let result; try { result={accepted:true,output:JSON.parse(appendDuplicateWordMeaning(raw,incoming))}; } catch(e) { if(e?.code!=='bad-request')throw e; result={accepted:false,output:[]}; } console.log(JSON.stringify({...result,raw,incoming}));`;
      const raw=JSON.stringify(existing);
      const actual=JSON.parse(execFileSync(process.execPath,['--experimental-strip-types','--input-type=module','-e',script],{input:JSON.stringify([raw,incoming]),encoding:'utf8'}).trim());
      // An independent oracle: assign each incoming entry an insertion gap in
      // the original sequence, then read all gaps left-to-right (no splice).
      const gaps=Array.from({length:existing.length+1},()=>[] as typeof incoming);
      for(const entry of incoming){const match=existing.map(e=>e.partOfSpeechId).lastIndexOf(entry.partOfSpeechId);gaps[match<0?existing.length:match+1]!.push(entry);}
      // For the final gap, matched entries precede unmatched ones.
      if(existing.length){const last=existing.at(-1)!.partOfSpeechId;const tail=gaps.at(-1)!;gaps[gaps.length-1]=[...tail.filter(e=>e.partOfSpeechId===last),...tail.filter(e=>e.partOfSpeechId!==last)];}
      const expected=[...gaps[0]!,...existing.flatMap((e,i)=>[e,...gaps[i+1]!])];
      return {'出力.受理':actual.accepted,'出力.返却件数':actual.output.length,'出力.入力不変':actual.raw===raw&&isDeepStrictEqual(actual.incoming,incoming),'出力.内容順序保持':actual.accepted?isDeepStrictEqual(actual.output,expected):actual.output.length===0};
    }
  };
}
