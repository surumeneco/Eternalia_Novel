import type { NovelNode, Content } from './novel.js';
type SpellingNode = Pick<NovelNode,'id'|'kind'|'parentId'|'deletedAt'> & {
  draft: Pick<Content,'title'|'details'>; published: {value: Pick<Content,'title'>}|null;
};
import { parseLanguageCharacters, type LanguageCharacter } from './language-structure.js';
import { hasSameLanguageSpellingCollision } from './spelling-collision.js';

export interface SpellingWarning {
  code: 'duplicate-spelling' | 'phonotactics' | 'unknown-alphabet';
  message: string;
}

/**
 * Only phonotactic failures remain warnings. Same-language duplicate spelling
 * is rejected by the domain write boundary; this editor diagnostic is advisory.
 * Never mutate a word or overwrite author content.
 */
export function diagnoseWordSpelling(library: {nodes: readonly SpellingNode[]}, wordId: string, rawSpell: string): SpellingWarning[] {
  const target=library.nodes.find(node => node.id===wordId && node.kind==='word' && node.deletedAt == null);
  if (!target || !target.parentId || typeof rawSpell!=='string') return [];
  const spell=rawSpell.trim();
  if (!spell) return [];
  const warnings:SpellingWarning[]=[];
  const duplicates=library.nodes.filter(node =>
    node.id!==wordId && node.kind==='word' && node.parentId===target.parentId &&
    node.deletedAt == null &&
    hasSameLanguageSpellingCollision(node.draft.title.trim()===spell,
      node.published?.value.title.trim()===spell));
  if (duplicates.length) warnings.push({
    code:'duplicate-spelling',
    message:'同じ言語内に同じスペルの単語が登録されています。保存できません。',
  });
  const language=library.nodes.find(node => node.id===target.parentId && node.kind==='language');
  return warnings.concat(diagnosePhonotactics(language?.draft.details.characters, spell));
}

/** The same advisory rules apply before a new word has a persistent ID. */
export function diagnosePhonotactics(characters: string|undefined, rawSpell: string): SpellingWarning[] {
  const spell=rawSpell.trim();
  if (!characters || !spell) return [];
  const warnings:SpellingWarning[]=[];
  let alphabet:LanguageCharacter[];
  try { alphabet=parseLanguageCharacters(characters); }
  catch { return warnings; }
  if (!alphabet.length) return warnings;
  // Accept a spelling if any sequence of registered glyphs satisfies the
  // language's start, transition and end constraints, even for multi-codepoint
  // script glyphs. No fixed one-character segmentation is assumed.
  const positions:Array<Set<string>>=Array.from({length:spell.length+1},()=>new Set<string>());
  const starts=alphabet.filter(character=>character.canStart);
  for(const character of starts) {
    if(spell.startsWith(character.glyph)) positions[character.glyph.length]!.add(character.id);
  }
  const byId=new Map(alphabet.map(character=>[character.id,character]));
  for(let pos=1;pos<spell.length;pos++) {
    for(const id of positions[pos]!) {
      const previous=byId.get(id);
      if (!previous) continue;
      for(const nextId of previous.nextIds) {
        const character=byId.get(nextId);
        if(character && spell.startsWith(character.glyph,pos)) {
          positions[pos+character.glyph.length]!.add(character.id);
        }
      }
    }
  }
  if ([...positions[spell.length]!].some(id=>byId.get(id)?.canEnd)) return warnings;
  const recognized=alphabet.some(character=>spell.includes(character.glyph));
  warnings.push(recognized?{
    code:'phonotactics',message:'登録された語頭・語末・後続文字の条件に一致しません。',
  }:{
    code:'unknown-alphabet',message:'綴りに登録済みの文字が見つかりません。',
  });
  return warnings;
}
