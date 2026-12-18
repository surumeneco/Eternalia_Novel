import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { projectAdminEditorContext, type AdminEditorRead, type AdminEditorNode, matchesAdminEditorEntry, projectAdminGrid, projectAdminManagement, projectAdminChapterPreview, projectAuthorReferenceRows, authorReferenceSummaries, authorReferenceDetail, authorReferenceLabelIds, type AuthorReferenceRead, type AuthorReferenceRow, type AuthorReferenceSummary, type AuthorReferenceDetail, type MaterialReferenceFilter, type MaterialReferenceKind, type AdminChapterPreview, type AdminManagementNode, type AdminOrderScope, type AdminGridNode, type Kind, type Library, type PublicRead, type PublicReadLibrary } from '@eternalia/contracts';
import { LocalAlphaLibraryService } from './local-alpha-library.service';
import { PostgresLibraryService } from './postgres-library.service';

/**
 * PostgreSQL is authoritative when DATABASE_URL is set.
 * Legacy preview JSON is read-only for migration compatibility and can NEVER
 * receive protected writes through Nest.
 */
@Injectable()
export class LibraryStorageService {
  constructor(
    private readonly postgres: PostgresLibraryService,
    private readonly legacy: LocalAlphaLibraryService,
  ) {}

  async read(): Promise<Library> {
    return this.postgres.enabled ? this.postgres.read() : this.legacy.read();
  }

  async readPublic(read: PublicRead, now: number): Promise<PublicReadLibrary> {
    return this.postgres.enabled ? this.postgres.readPublic(read,now) : this.legacy.read();
  }

  async readSeriesName(id: string): Promise<string | null> {
    if (this.postgres.enabled) return this.postgres.readSeriesName(id);
    // Read-only legacy preview has no indexed backing store.
    const { nodes } = await this.legacy.read();
    return nodes.find(node => node.id === id && node.kind === 'series' &&
      node.parentId === null && node.deletedAt == null)?.draft.title ?? null;
  }

  async readAdminEditorEntry(seriesId: string, kind: Kind, nodeId: string): Promise<boolean> {
    return this.postgres.enabled ? this.postgres.readAdminEditorEntry(seriesId,kind,nodeId)
      : matchesAdminEditorEntry((await this.legacy.read()).nodes,seriesId,kind,nodeId);
  }

  async readAdminEditorContext(read: AdminEditorRead): Promise<AdminEditorNode[]> {
    return this.postgres.enabled ? this.postgres.readAdminEditorContext(read)
      : projectAdminEditorContext(await this.legacy.read(),read);
  }

  async readWordInput(seriesId:string, languageId:string, part:'characters'|'origins') {
    if (this.postgres.enabled) return this.postgres.readWordInput(seriesId,languageId,part);
    const {nodes}=await this.legacy.read();
    if (!matchesAdminEditorEntry(nodes.filter(n=>n.deletedAt==null),seriesId,'language',languageId)) return null;
    if (part==='characters') return {characters:nodes.find(n=>n.id===languageId)!.draft.details.characters ?? '[]'};
    const languages=new Set(nodes.filter(n=>n.deletedAt==null && n.kind==='language' && n.parentId===seriesId).map(n=>n.id));
    return {origins:nodes.filter(n=>languages.has(n.id) ||
      (n.deletedAt==null && n.kind==='word' && n.parentId && languages.has(n.parentId)))
      .map(n=>({id:n.id,parentId:n.parentId,title:n.draft.title}))};
  }

  async readAdminGrid(kind: Kind, seriesId: string | null): Promise<AdminGridNode[]> {
    return this.postgres.enabled ? this.postgres.readAdminGrid(kind, seriesId)
      : projectAdminGrid(await this.legacy.read(), kind, seriesId);
  }

  async readAdminManagement(seriesId: string | null, order?: AdminOrderScope): Promise<AdminManagementNode[]> {
    return this.postgres.enabled ? this.postgres.readAdminManagement(seriesId, order)
      : projectAdminManagement(await this.legacy.read(), seriesId, order);
  }

  async readAdminChapterPreview(seriesId: string, chapterId: string): Promise<AdminChapterPreview | null> {
    return this.postgres.enabled ? this.postgres.readAdminChapterPreview(seriesId, chapterId)
      : projectAdminChapterPreview(await this.legacy.read(), seriesId, chapterId);
  }

  private async readAuthorReferenceRows(seriesId:string,read:AuthorReferenceRead):Promise<AuthorReferenceRow[]> {
    return this.postgres.enabled ? this.postgres.readAuthorReferenceRows(seriesId,read)
      : projectAuthorReferenceRows(await this.legacy.read(),seriesId,read);
  }

  async searchAuthorReferences(seriesId:string,kind:MaterialReferenceFilter,query:string,excludeId?:string):Promise<AuthorReferenceSummary[]> {
    return authorReferenceSummaries(await this.readAuthorReferenceRows(seriesId,{mode:'search',kind,query}),kind,query,excludeId);
  }

  async readAuthorReference(seriesId:string,kind:MaterialReferenceKind,id:string):Promise<AuthorReferenceDetail|null> {
    const rows=await this.readAuthorReferenceRows(seriesId,{mode:'detail',kind,id});
    const labelIds=kind==='word'?authorReferenceLabelIds(rows,id):[];
    const labels=labelIds.length?await this.readAuthorReferenceRows(seriesId,{mode:'labels',kind:'word',ids:labelIds}):[];
    return authorReferenceDetail(rows,kind,id,labels);
  }

  async mutate(transform: (library: Library) => Library): Promise<Library> {
    if (!this.postgres.enabled) {
      throw new ServiceUnavailableException('PostgreSQLを設定してください。');
    }
    return this.postgres.mutate(transform);
  }
}
