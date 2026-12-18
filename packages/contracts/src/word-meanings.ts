import { rejectAuthorInput } from './author-input.js';
/**
 * Domain shape for a single word's independently identified meanings.
 * Etymologies belong to a meaning (not merely to a spelling or part of speech).
 */
export interface WordEtymology {
  id: string;
  languageId?: string;
  wordId?: string;
  note: string;
  // Public-only labels are derived from published referenced nodes.
  languageTitle?: string;
  wordTitle?: string;
}
export interface WordMeaning {
  id: string;
  /** Stable ID of a class in the owning language's master; empty means unspecified. */
  partOfSpeechId: string;
  /** Computed presentation label in public reader projections; never an editable reference. */
  partOfSpeech?: string;
  definition: string;
  etymologies: WordEtymology[];
}

const identifier = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function invalid(message: string): never {
  throw { code: 'bad-request', message };
}
function boundedText(value: unknown, maximum: number, label: string): string {
  if (typeof value !== 'string' || value.length > maximum) invalid(label + 'の形式が不正です。');
  return value;
}
function reference(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || !identifier.test(value)) invalid(label + 'が不正です。');
  return value;
}
export function parseWordMeanings(raw: string): WordMeaning[] {
  let decoded: unknown;
  try { decoded = JSON.parse(raw); } catch { invalid('単語の意味データがJSONではありません。'); }
  if (!Array.isArray(decoded)) invalid('意味データが不正です。');
  if (decoded.length>30) rejectAuthorInput('word-meaning-limit','意味は最大30件です。');
  const ids = new Set<string>();
  return decoded.map((input: unknown) => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('意味データが不正です。');
    const value = input as Record<string, unknown>;
    const id = reference(value.id, '意味ID');
    if (!id || ids.has(id)) invalid('意味IDが欠落または重複しています。');
    ids.add(id);
    if (value.partOfSpeech !== undefined) invalid('品詞名ではなく品詞マスタIDを指定してください。');
    const partOfSpeechId = reference(value.partOfSpeechId, '品詞マスタID') ?? '';
    const definition = boundedText(value.definition ?? '', 2000, '意味');
    if (!partOfSpeechId && !definition.trim()) invalid('意味または品詞を入力してください。');
    if (!Array.isArray(value.etymologies)) invalid('語源の形式が不正です。');
    if (value.etymologies.length>12) rejectAuthorInput('word-origin-limit','語源は意味ごとに最大12件です。');
    const etymologyIds = new Set<string>();
    const etymologies = value.etymologies.map((source: unknown) => {
      if (!source || typeof source !== 'object' || Array.isArray(source)) invalid('語源の形式が不正です。');
      const etymology = source as Record<string, unknown>;
      const etymologyId = reference(etymology.id, '語源ID');
      if (!etymologyId || etymologyIds.has(etymologyId)) invalid('語源IDが欠落または重複しています。');
      etymologyIds.add(etymologyId);
      const languageId = reference(etymology.languageId, '語源の言語ID');
      const wordId = reference(etymology.wordId, '語源の単語ID');
      if (wordId && !languageId) invalid('語源の参照語には参照言語が必要です。');
      const note = boundedText(etymology.note ?? '', 1000, '語源の説明');
      if (!languageId && !note.trim()) invalid('語源には参照先または説明が必要です。');
      return { id: etymologyId, ...(languageId ? { languageId } : {}),
        ...(wordId ? { wordId } : {}), note };
    });
    return { id, partOfSpeechId, definition, etymologies };
  });
}

/**
 * Proposed content of a rejected duplicate word is kept in the existing word's
 * local editor buffer. Never writes the library or its published snapshot.
 */
export function appendDuplicateWordMeaning(
  raw: string, entry: { id: string; partOfSpeechId: string; definition: string } | WordMeaning[],
): string {
  const original = raw || '[]';
  // Validate the complete arrays, but keep the actual editor values (including
  // whitespace and the complete nested etymology records) until explicit save.
  parseWordMeanings(original);
  const existing = JSON.parse(original) as WordMeaning[];
  const incoming: WordMeaning[] = Array.isArray(entry) ? entry : [{
    id: entry.id, partOfSpeechId: reference(entry.partOfSpeechId, '品詞マスタID') ?? '',
    definition: boundedText(entry.definition, 2000, '意味'), etymologies: [],
  }];
  if (existing.length + incoming.length > 30) invalid('この単語に登録できる意味は最大30件です。');
  parseWordMeanings(JSON.stringify([...existing, ...incoming]));

  // Locate the final existing occurrence of each POS, not a grouped or sorted
  // view of the existing meanings. The incoming order is stable within each
  // insertion gap, and unmatched meanings are appended in their input order.
  const last = new Map<string, number>();
  existing.forEach((meaning, index) => last.set(meaning.partOfSpeechId, index));
  const merged = existing.flatMap((meaning, index) => last.get(meaning.partOfSpeechId) === index
    ? [meaning, ...incoming.filter(value => value.partOfSpeechId === meaning.partOfSpeechId)]
    : [meaning]);
  merged.push(...incoming.filter(meaning => !last.has(meaning.partOfSpeechId)));
  return JSON.stringify(merged);
}
