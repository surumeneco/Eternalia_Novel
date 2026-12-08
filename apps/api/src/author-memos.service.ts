import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
  OnModuleDestroy, ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { referenceNeedle, referenceMatches, type AuthorReferenceSummary, type AuthorReferenceDetail } from '@eternalia/contracts';
import { Pool, type PoolClient } from 'pg';
import { requireLiveSeries } from './series-catalog-scope';

export interface MemoContent { title: string; body: string; tags: string[]; }
export interface AuthorMemo extends MemoContent {
  id: string;
  seriesId?: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
}
type MemoRow = {
  id: string; series_id: string | null; title: string; body: string; tags: string[];
  revision: number; created_at: Date; updated_at: Date;
};
function project(row: MemoRow): AuthorMemo {
  return { id: row.id,...(row.series_id === null ? {} : {seriesId: row.series_id}),title: row.title,body: row.body,tags: row.tags,
    revision: row.revision,createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString() };
}
export function validateMemo(raw: unknown): MemoContent {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BadRequestException('メモはJSONオブジェクトで指定してください。');
  }
  const data = raw as Record<string, unknown>;
  if (typeof data.title !== 'string' || !data.title.trim() || data.title.length > 150) {
    throw new BadRequestException('メモのタイトルは1～150文字です。');
  }
  if (typeof data.body !== 'string' || data.body.length > 100_000) {
    throw new BadRequestException('メモ本文が不正です。');
  }
  if (!Array.isArray(data.tags) || data.tags.length > 30 ||
    !data.tags.every(tag => typeof tag === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tag))) {
    throw new BadRequestException('タグは登録済みのマスタIDで最大30件指定してください。');
  }
  const tags = (data.tags as string[]).map(tag => tag.toLowerCase());
  if (new Set(tags).size !== tags.length) {
    throw new BadRequestException('同じタグが重複しています。');
  }
  return { title: data.title.trim(), body: data.body, tags };
}

@Injectable()
export class AuthorMemosService implements OnModuleDestroy {
  private readonly pool: Pool | null = process.env.DATABASE_URL
    ? new Pool({ connectionString: process.env.DATABASE_URL, max: 3 }) : null;
  private database(): Pool {
    if (!this.pool) throw new ServiceUnavailableException('データベースが設定されていません。');
    return this.pool;
  }
  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.database().connect();
    try {
      await client.query('BEGIN');
      // Master deletion and memo writes share this transaction-scoped lock.
      await client.query('SELECT pg_advisory_xact_lock(23141029)');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
  private async ensureRegisteredTags(client: PoolClient, ids: string[], scope: string | null): Promise<void> {
    if (!ids.length) return;
    const result = await client.query<{ id: string }>(
      'SELECT id FROM common_master_tags WHERE id=ANY($1::uuid[]) AND series_id IS NOT DISTINCT FROM $2::uuid', [ids,scope]);
    if (result.rows.length !== ids.length) {
      throw new BadRequestException('未登録のタグIDをメモへ指定できません。');
    }
  }
  async list(seriesId?: string): Promise<AuthorMemo[]> {
    const pool = this.database();
    const scope = await requireLiveSeries(pool,seriesId);
    const result = await pool.query<MemoRow>(
      `SELECT id,series_id,title,body,tags,revision,created_at,updated_at FROM author_memos
       WHERE series_id IS NOT DISTINCT FROM $1::uuid AND deleted_at IS NULL ORDER BY updated_at DESC,id`, [scope]
    );
    return result.rows.map(project);
  }
  async searchReferences(seriesId:string,query:string):Promise<AuthorReferenceSummary[]> {
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(seriesId))return [];
    const needle=referenceNeedle(query);
    const result=await this.database().query<{id:string;title:string;body:string}>(`
      SELECT m.id,m.title,CASE WHEN $2 THEN m.body ELSE '' END AS body
      FROM author_memos m JOIN content_nodes s ON s.id=m.series_id
      WHERE s.id=$1::uuid AND s.kind='series' AND s.parent_id IS NULL AND s.deleted_at IS NULL
        AND m.deleted_at IS NULL ORDER BY m.updated_at DESC,m.id
    `,[seriesId,!!needle]);
    return result.rows.filter(m=>referenceMatches([m.title,m.body],needle))
      .map(m=>({id:m.id,kind:'memo' as const,title:m.title,parentLabel:''}))
      .sort((a,b)=>a.title.localeCompare(b.title,'ja')).slice(0,100);
  }
  async readReference(seriesId:string,id:string):Promise<AuthorReferenceDetail|null> {
    const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    if(!uuid.test(seriesId)||!uuid.test(id))return null;
    const result=await this.database().query<{id:string;title:string;body:string}>(`
      SELECT m.id,m.title,m.body FROM author_memos m JOIN content_nodes s ON s.id=m.series_id
      WHERE s.id=$1::uuid AND s.kind='series' AND s.parent_id IS NULL AND s.deleted_at IS NULL
        AND m.id=$2::uuid AND m.deleted_at IS NULL
    `,[seriesId,id]);
    const row=result.rows[0];
    return row?{id:row.id,kind:'memo',title:row.title,parentLabel:'',body:row.body,hasSnapshot:false}:null;
  }
  async get(id: string, seriesId: string): Promise<AuthorMemo> {
    this.validateIdentity(id);
    const pool = this.database(), scope = await requireLiveSeries(pool,seriesId);
    return project(await this.requireMemo(pool,id,scope));
  }
  private validateIdentity(id: string, revision?: number): void {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
        (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 1))) {
      throw new BadRequestException('IDまたは改訂番号が不正です。');
    }
  }
  private async requireMemo(client: Pool | PoolClient,id: string,scope: string | null): Promise<MemoRow> {
    const result = await client.query<MemoRow>(
      `SELECT id,series_id,title,body,tags,revision,created_at,updated_at FROM author_memos
       WHERE id=$1 AND series_id IS NOT DISTINCT FROM $2::uuid AND deleted_at IS NULL`,[id,scope]);
    if (!result.rows[0]) throw new NotFoundException('メモが見つかりません。');
    return result.rows[0];
  }
  async create(input: MemoContent, seriesId?: string): Promise<AuthorMemo> {
    const memo = validateMemo(input);
    return this.transaction(async client => {
      const scope = await requireLiveSeries(client,seriesId);
      await this.ensureRegisteredTags(client,memo.tags,scope);
      const id = randomUUID();
      const result = await client.query<MemoRow>(
        `INSERT INTO author_memos (id,title,body,tags,series_id) VALUES ($1,$2,$3,$4::jsonb,$5)
         RETURNING id,series_id,title,body,tags,revision,created_at,updated_at`,
        [id,memo.title,memo.body,JSON.stringify(memo.tags),scope],
      );
      return project(result.rows[0]!);
    });
  }
  async edit(id: string, expectedRevision: number, input: MemoContent, seriesId?: string): Promise<AuthorMemo> {
    this.validateIdentity(id,expectedRevision ?? 0);
    const memo = validateMemo(input);
    return this.transaction(async client => {
      const scope = await requireLiveSeries(client,seriesId);
      const prior = await this.requireMemo(client,id,scope);
      if (prior.revision !== expectedRevision) throw new ConflictException('メモが他の編集により更新されました。');
      await this.ensureRegisteredTags(client,memo.tags,scope);
      const result = await client.query<MemoRow>(
        `UPDATE author_memos SET
           title=$3,body=$4,tags=$5::jsonb,revision=revision+1,updated_at=NOW()
         WHERE id=$1 AND revision=$2 AND series_id IS NOT DISTINCT FROM $6::uuid AND deleted_at IS NULL
         RETURNING id,series_id,title,body,tags,revision,created_at,updated_at`,
        [id,expectedRevision,memo.title,memo.body,JSON.stringify(memo.tags),scope],
      );
      if (result.rows[0]) return project(result.rows[0]);
      throw new ConflictException('メモが他の編集により更新されました。');
    });
  }
  async remove(id: string,expectedRevision: number,seriesId: string): Promise<{ok: true}> {
    this.validateIdentity(id,expectedRevision ?? 0);
    return this.transaction(async client => {
      const scope = await requireLiveSeries(client,seriesId);
      const prior = await this.requireMemo(client,id,scope);
      if (prior.revision !== expectedRevision) throw new ConflictException('メモが他の編集により更新されました。');
      const result = await client.query(
        `UPDATE author_memos SET deleted_at=NOW(),updated_at=NOW(),revision=revision+1
         WHERE id=$1 AND revision=$2 AND series_id IS NOT DISTINCT FROM $3::uuid AND deleted_at IS NULL`,[id,expectedRevision,scope]);
      if (!result.rowCount) throw new ConflictException('メモが他の編集により更新されました。');
      return {ok: true};
    });
  }
  async onModuleDestroy(): Promise<void> { await this.pool?.end(); }
}
