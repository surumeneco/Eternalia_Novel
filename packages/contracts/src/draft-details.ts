import type { Details, Kind } from './novel.js';

// Only author-owned fields belong here. Display labels and derived references
// are produced by the publication and reader projections.
const fields: Record<Kind, readonly string[]> = {
  series: [], volume: [], part: [], chapter: [], grammar: [], tipSection: [],
  category: ['presets'], tip: ['tagIds','relatedTipIds'],
  language: ['usagePeriod','characters','wordClasses'], word: ['meanings'],
  periodization: ['relativeYears','timelineBase'], event: ['year'],
};
const structured: Record<string,readonly string[]> = {
  presets: ['title','body'],
  characters: ['id','glyph','pronunciation','canStart','canEnd','nextIds'],
  wordClasses: ['id','name','description'],
  meanings: ['id','partOfSpeechId','definition','etymologies'],
};
const originFields = ['id','languageId','wordId','note'];

function unexpected(row: unknown, allowed: readonly string[]): boolean {
  return !!row && typeof row === 'object' && Object.keys(row).some(key=>!allowed.includes(key));
}
function containsExtra(key:string, raw:string | undefined): boolean {
  if (raw === undefined) return false;
  // Kind-specific parsers still check shape, lengths, references and IDs.
  let rows: unknown;
  try { rows = JSON.parse(raw); } catch { return false; }
  if (!Array.isArray(rows)) return false;
  return rows.some(row => unexpected(row,structured[key]!) ||
    (key === 'meanings' && Array.isArray(row?.etymologies) &&
      row.etymologies.some((origin:unknown)=>unexpected(origin,originFields))));
}
function reject(): never {
  throw {code:'bad-request',message:'この種類では保存できない詳細項目があります。'};
}

/** Enforce the write contract without rewriting old drafts or snapshots.
 * A legacy field is read-only. An operation that would silently discard
 * unrecognised nested data must fail before the existing draft is replaced.
 */
export function checkDraftDetails(kind: Kind, next: Details, previous?: Details): void {
  const allowed = fields[kind];
  for (const key of Object.keys(next)) {
    if (!allowed.includes(key) && (!previous || !Object.hasOwn(previous,key) || previous[key] !== next[key])) reject();
  }
  if (previous) {
    for (const [key,value] of Object.entries(previous)) if (!allowed.includes(key)) next[key] = value;
  }
  for (const key of allowed) {
    if (!Object.hasOwn(structured,key) || next[key] === previous?.[key]) continue;
    if (containsExtra(key,next[key])) reject();
    if (containsExtra(key,previous?.[key])) {
      throw {code:'bad-request',message:'既存の詳細データに未対応の項目があるため、この欄の更新を中止しました。'};
    }
  }
}
