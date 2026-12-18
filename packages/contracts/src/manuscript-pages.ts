/**
 * Canonical chapter body is a sequenced array. The legacy marker-joined text
 * is kept as a derived compatibility projection for older alpha clients.
 */
export const PAGE_MARKER = '[[page]]';

/** Non-mutating read of canonical pages, with old content fallback. */
export function pagesForChapter(content: { body?: string; pages?: readonly string[] }): string[] {
  if (content.pages) return [...content.pages];
  if (content.body === undefined) throw new TypeError('Chapter body is missing');
  return content.body.split(PAGE_MARKER);
}

/** Validate the exact page array before it enters the draft or published snapshot. */
export function validateChapterPages(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0 ||
      raw.some(page => typeof page !== 'string')) {
    throw { code: 'bad-request', message: 'ページ配列が不正です。' };
  }
  const pages = raw as string[];
  return [...pages];
}

export function joinChapterPages(pages: readonly string[]): string {
  return pages.join(PAGE_MARKER);
}
