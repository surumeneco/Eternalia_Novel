/** Public API projection: no drafts, author metadata or authentication secrets. */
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
  /** Configured public start; publishedAt is the snapshot update time. */
  publicSince: number;
  publishedAt: number;
  /** Present on recent-feed items: already-public ancestor series. */
  seriesId?: string;
}

export type ReaderScreenNode = Omit<ReaderNode,'content'> & { content: Pick<ReaderNode['content'],'title'|'details'> & Partial<Pick<ReaderNode['content'],'body'|'pages'>> };

/** Public recent-feed metadata, never derived from a draft or its edit time. */
export interface RecentReaderNode extends ReaderNode {
  seriesId: string;
  seriesTitle: string;
}
