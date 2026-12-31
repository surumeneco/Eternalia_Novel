import {
  pagesForChapter, parseLanguageCharacters, parseLanguageWordClasses, parsePresets,
  parseTipRelationIds, parseTipTagIds, parseWordMeanings,
  type AdminEditorNode, type Content,
} from '@eternalia/contracts';
import type { UiMessageKey } from '../composables/useUiLocale';

// Only show author-editable fields, resolving internal references in each
// version's own editor context. Neither a revision nor raw IDs help compare.
export function draftComparisonText(
  node: AdminEditorNode, draft: Content, context: ReadonlyMap<string, AdminEditorNode>,
  tags: ReadonlyMap<string, string>, t: (key: UiMessageKey) => string,
): string {
  const {details} = draft;
  const lines=[draft.title];
  const title=(id?:string|null)=>id ? context.get(id)?.draft.title ?? t('apiErrorNotFound') : '';
  const field=(label:UiMessageKey,value?:string)=>lines.push(t(label)+'  '+(value || '—'));
  if(node.kind==='chapter'){
    pagesForChapter(draft).forEach((page,i)=>lines.push('['+(i+1)+']\n'+page));
  } else if (draft.body!==undefined) lines.push(draft.body || '—');
  switch (node.kind) {
    case 'periodization':
      field('readerRelativeYear',details.relativeYears);
      if(details.timelineBase==='true')lines.push(t('readerTimelineBaseYear'));
      break;
    case 'event':
      field('readerTimelineLocalYear',details.year);
      break;
    case 'category':
      for (const preset of parsePresets(details.presets ?? '[]')) {
        field('presetName',preset.title);
        lines.push(preset.body);
      }
      break;
    case 'tip':
      field('readerKindCategory',title(node.parentId));
      field('tipTags',parseTipTagIds(details.tagIds ?? '[]').map(id=>tags.get(id) ?? t('readerTagUnavailable')).join(', '));
      field('tipRelated',parseTipRelationIds(details.relatedTipIds ?? '[]').map(id=>
        [title(context.get(id)?.parentId),title(id)].filter(Boolean).join(' - ')).join(', '));
      break;
    case 'language': {
      field('languageUsagePeriod',details.usagePeriod);
      const letters=parseLanguageCharacters(details.characters ?? '[]');
      const glyphs=new Map(letters.map(c=>[c.id,c.glyph]));
      for(const c of letters){
        field('readerCharacters',c.glyph);
        field('readerPronunciation',c.pronunciation);
        field('readerFollowingChars',c.nextIds.map(id=>glyphs.get(id)).join(', '));
        field('readerStartAllowed',t(c.canStart?'readerYes':'readerNo'));
        field('readerEndAllowed',t(c.canEnd?'readerYes':'readerNo'));
      }
      for(const c of parseLanguageWordClasses(details.wordClasses ?? '[]')){
        field('readerWordClasses',c.name);
        lines.push(c.description);
      }
      break;
    }
    case 'word': {
      const parent=context.get(node.parentId ?? '');
      const classes=new Map(parseLanguageWordClasses(parent?.draft.details.wordClasses ?? '[]').map(c=>[c.id,c.name]));
      for(const meaning of parseWordMeanings(details.meanings ?? '[]')){
        field('readerWordClasses',classes.get(meaning.partOfSpeechId));
        field('readerMeanings',meaning.definition);
        for(const source of meaning.etymologies){
          field('readerEtymology',[title(source.languageId),title(source.wordId),source.note].filter(Boolean).join(' - '));
        }
      }
      break;
    }
  }
  return lines.join('\n');
}
