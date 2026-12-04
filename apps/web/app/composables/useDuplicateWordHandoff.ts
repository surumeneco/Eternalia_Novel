import type { WordMeaning } from '@eternalia/contracts';

interface WordSourceBase {
  path: string;
  seriesId: string;
  languageId: string;
  title: string;
}
export type DuplicateWordSource = WordSourceBase & (
  | { kind: 'create'; isPublic: boolean; partOfSpeechId: string; definition: string }
  | { kind: 'edit'; nodeId: string; revision: number; body: string; details: Record<string, string> }
);
export type DuplicateWordFailure = 'studioWordDuplicateNotFound' | 'studioWordDuplicateLimit' |
  'studioWordDuplicateInvalid' | 'studioWordDuplicateNavigationFailed' | 'studioWordDuplicateChanged';
export interface DuplicateWordHandoff {
  source: DuplicateWordSource;
  targetId: string;
  targetPath: string;
  incoming: WordMeaning[];
  phase: 'pending' | 'recover';
  failure?: DuplicateWordFailure;
}
/** Client-only, one-use editor transfer. Never persisted or put into a URL. */
export const useDuplicateWordHandoff = () => useState<DuplicateWordHandoff | null>('studio-duplicate-word-handoff', () => null);
