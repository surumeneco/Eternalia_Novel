export interface RichToken { base: string; reading?: string }

export function tokenizeRichContent(source: string): RichToken[] {
  const result: RichToken[] = [];
  const pattern = /｜([^｜《》\r\n\u0085\u2028\u2029]+)《([^｜《》\r\n\u0085\u2028\u2029]+)》/g;
  let offset = 0, match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    if (match.index > offset) result.push({ base: source.slice(offset, match.index) });
    result.push({ base: match[1] ?? '', reading: match[2] ?? undefined });
    offset = pattern.lastIndex;
  }
  if (offset < source.length) result.push({ base: source.slice(offset) });
  return result;
}

/** Cards clamp rendered lines, including when more than 150 graphemes fit. */
export function richContentPlainText(source: string): string {
  return tokenizeRichContent(source).map(token => token.base).join('')
    .replace(/\[\[page\]\]/g, ' ').replace(/\s+/gu, ' ').trim();
}

/** Search and timeline previews also have a grapheme limit. */
export function richContentExcerpt(source: string, limit = 150): string {
  const plain = richContentPlainText(source);
  let excerpt = '', count = 0;
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(plain)) {
    if (count++ === limit) return excerpt + '…';
    excerpt += segment;
  }
  return excerpt;
}
