/** Reader projections. Only the authenticated reader may include private items. */
export type ReaderKind = 'series' | 'volume' | 'part' | 'chapter' | 'category' |
  'tip' | 'tipSection' | 'language' | 'word' | 'grammar' | 'periodization' | 'event';

export interface ReaderNode {
  authorStatus?: 'private'|'unpublished';
  id: string;
  kind: ReaderKind;
  parentId: string | null;
  order: number;
  content: {
    title: string;
    body?: string;
    pages?: string[];
    details: Record<string, string>;
  };
  /** The author-only draft projection has neither publication date. */
  publicSince: number | null;
  publishedAt: number | null;
  draftUpdatedAt?: number;
  /** Present on recent-feed items. */
  seriesId?: string;
}

export type ReaderScreenNode = Omit<ReaderNode,'content'> & { content: Pick<ReaderNode['content'],'title'|'details'> & Partial<Pick<ReaderNode['content'],'body'|'pages'>> };

/** The feed names the enclosing series in the current reader scope. */
export interface RecentReaderNode extends ReaderNode {
  seriesId: string;
  seriesTitle: string;
}
