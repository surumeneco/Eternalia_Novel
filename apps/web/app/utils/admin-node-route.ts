import type { ReaderKind } from '../types/reader';

const groups: Record<Exclude<ReaderKind,'series'>,string> = {
  volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',
  category:'settings/categories',tip:'settings/tips',tipSection:'settings/sections',
  language:'dictionaries/languages',word:'dictionaries/words',grammar:'dictionaries/grammar',
  periodization:'timeline/periods',event:'timeline/events',
};
export function adminGridPath(seriesId: string|null, kind:ReaderKind):string {
  if(kind==='series')return '/admin/series';
  if(!seriesId)throw new Error('series required');
  return '/admin/series/'+encodeURIComponent(seriesId)+'/'+(kind==='language'?'dictionaries':groups[kind]);
}
export function adminEditPath(seriesId:string,kind:ReaderKind,id:string):string {
  if(kind==='series')return '/admin/series/'+encodeURIComponent(id)+'/edit';
  return '/admin/series/'+encodeURIComponent(seriesId)+'/'+groups[kind]+'/'+encodeURIComponent(id)+'/edit';
}
export function adminCreatePath(seriesId:string|null,kind:ReaderKind,parentId:string|null):string {
  if(kind==='series')return '/admin/series/create';
  if(!seriesId||!parentId)throw new Error('parent and series required');
  return '/admin/series/'+encodeURIComponent(seriesId)+'/create/'+encodeURIComponent(kind)+'/'+encodeURIComponent(parentId);
}

export function adminChapterPreviewPath(seriesId:string,id:string):string {
  return adminGridPath(seriesId,'chapter')+'/'+encodeURIComponent(id)+'/preview';
}

// Only kinds whose author-managed order is part of the canonical contract.
export const manualOrderParentKind = {
  series:null, volume:'series', part:'volume', chapter:'part',
  category:'series', tipSection:'tip', language:'series', grammar:'language',
  periodization:'series', event:'periodization',
} as const satisfies Partial<Record<ReaderKind,ReaderKind|null>>;
export type ManualOrderKind = keyof typeof manualOrderParentKind;
export function isManualOrderKind(kind:string):kind is ManualOrderKind {
  return Object.hasOwn(manualOrderParentKind,kind);
}

export const adminKindLabel = {
  series:'studioKindSeries',volume:'readerKindVolume',part:'readerKindPart',chapter:'readerKindChapter',
  category:'readerKindCategory',tip:'readerKindTip',tipSection:'readerKindTipSection',
  language:'readerKindLanguage',word:'readerKindWord',grammar:'readerKindGrammar',
  periodization:'readerKindPeriodization',event:'readerKindEvent',
} as const satisfies Record<ReaderKind,string>;
