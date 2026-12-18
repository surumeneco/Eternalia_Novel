import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { type AdminEditorRead, type AdminEditorNode, authorReferenceSummaries, authorReferenceDetail, authorReferenceLabelIds, type AuthorReferenceRead, type AuthorReferenceRow, type AuthorReferenceSummary, type AuthorReferenceDetail, type MaterialReferenceFilter, type MaterialReferenceKind, type AdminChapterPreview, type AdminManagementNode, type AdminOrderScope, type AdminGridNode, type Kind, type Library, type PublicRead, type PublicReadLibrary } from '@eternalia/contracts';
import { PostgresLibraryService } from './postgres-library.service';

@Injectable()
export class LibraryStorageService {
  constructor(private readonly postgres: PostgresLibraryService) {}

  async read(): Promise<Library> {
    return this.postgres.read();
  }

  async readPublic(read: PublicRead, now: number): Promise<PublicReadLibrary> {
    return this.postgres.readPublic(read,now);
  }

  async readSeriesName(id: string): Promise<string | null> {
    return this.postgres.readSeriesName(id);
  }

  async readAdminEditorEntry(seriesId: string, kind: Kind, nodeId: string): Promise<boolean> {
    return this.postgres.readAdminEditorEntry(seriesId,kind,nodeId);
  }

  async readAdminEditorContext(read: AdminEditorRead): Promise<AdminEditorNode[]> {
    return this.postgres.readAdminEditorContext(read);
  }

  async readWordInput(seriesId:string, languageId:string, part:'characters'|'origins') {
    return this.postgres.readWordInput(seriesId,languageId,part);
  }

  async readAdminGrid(kind: Kind, seriesId: string | null): Promise<AdminGridNode[]> {
    return this.postgres.readAdminGrid(kind, seriesId);
  }

  async readAdminManagement(seriesId: string | null, order?: AdminOrderScope): Promise<AdminManagementNode[]> {
    return this.postgres.readAdminManagement(seriesId, order);
  }

  async readAdminChapterPreview(seriesId: string, chapterId: string): Promise<AdminChapterPreview | null> {
    return this.postgres.readAdminChapterPreview(seriesId, chapterId);
  }

  private async readAuthorReferenceRows(seriesId:string,read:AuthorReferenceRead):Promise<AuthorReferenceRow[]> {
    return this.postgres.readAuthorReferenceRows(seriesId,read);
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
