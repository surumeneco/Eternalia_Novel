import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { projectAdminGrid, projectAdminManagement, projectAdminChapterPreview, type AdminChapterPreview, type AdminManagementNode, type AdminOrderScope, type AdminGridNode, type Kind, type Library } from '@eternalia/contracts';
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

  async readSeriesName(id: string): Promise<string | null> {
    if (this.postgres.enabled) return this.postgres.readSeriesName(id);
    // Read-only legacy preview has no indexed backing store.
    const { nodes } = await this.legacy.read();
    return nodes.find(node => node.id === id && node.kind === 'series' &&
      node.parentId === null && node.deletedAt == null)?.draft.title ?? null;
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

  async mutate(transform: (library: Library) => Library): Promise<Library> {
    if (!this.postgres.enabled) {
      throw new ServiceUnavailableException('PostgreSQLを設定してください。');
    }
    return this.postgres.mutate(transform);
  }
}
