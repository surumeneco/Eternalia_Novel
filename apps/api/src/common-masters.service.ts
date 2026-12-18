import { inputConflict, invalidInput } from './author-input-error';
import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
  OnModuleDestroy, ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import { requireLiveSeries } from './series-catalog-scope';
import { deleteAdmission } from './master-delete-admission';
export { deleteAdmission } from './master-delete-admission';

export type MasterType = 'tags' | 'classifications';
export interface MasterRow {
  id: string;
  seriesId?: string;
  group?: string | null;
  kind?: string;
  name: string;
  value?: string;
  order: number;
  revision: number;
}
type StorageRow = {
  id: string;
  series_id?: string;
  group_name?: string | null;
  kind?: string;
  name: string;
  value?: string;
  sort_order: number;
  revision: number;
};
const masters = {
  tags: { table: 'common_master_tags', scope: 'group_name' },
  classifications: { table: 'common_master_divisions', scope: 'kind' },
} as const;
function config(type: string) {
  if (type !== 'tags' && type !== 'classifications') {
    throw new NotFoundException('マスタが見つかりません。');
  }
  return masters[type];
}
function validString(value: unknown, field:'name'|'group'|'kind'): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 100) {
    if (field==='group') throw invalidInput('invalid-tag-group','タググループは100文字以内で入力してください。');
    if (field==='kind') throw invalidInput('invalid-division-kind','区分種別は1～100文字で入力してください。');
    if (typeof value==='string' && value.length>100) throw invalidInput('master-name-limit','名称は100文字以内で入力してください。');
    throw invalidInput('master-name-required','名称を入力してください。');
  }
  return value.trim();
}
function validOrder(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0 || (value as number) > 1_000_000) {
    throw invalidInput('invalid-master-order','表示順は0以上1000000以下の整数です。');
  }
  return value as number;
}
function validRevision(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1) {
    throw new BadRequestException('改訂番号が不正です。');
  }
  return value as number;
}
function validId(value: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new BadRequestException('IDが不正です。');
  }
  return value;
}
function body(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BadRequestException('JSONオブジェクトが必要です。');
  }
  return raw as Record<string, unknown>;
}
function parse(type: MasterType, raw: unknown) {
  const data = body(raw);
  const scope = type === 'classifications' ? validString(data.kind, 'kind')
    : data.group == null || (typeof data.group === 'string' && !data.group.trim())
      ? null : validString(data.group, 'group');
  const name = validString(data.name, 'name');
  const order = validOrder(data.order);
  const value = type === 'classifications'
    ? (typeof data.value === 'string' && data.value.length <= 500 ? data.value : null)
    : undefined;
  if (value === null) throw invalidInput('invalid-division-value','区分値は500文字以内で入力してください。');
  return { scope, name, value, order };
}
function present(type: MasterType, row: StorageRow): MasterRow {
  return {
    id: row.id,
    ...(row.series_id ? {seriesId: row.series_id} : {}),
    ...(type === 'tags' ? { group: row.group_name ?? null } : { kind: row.kind, value: row.value }),
    name: row.name, order: Number(row.sort_order), revision: Number(row.revision),
  };
}
function translateSql(error: unknown): never {
  const {code,constraint} = (error ?? {}) as { code?:string; constraint?:string };
  if (code === '23505' && constraint === 'common_master_tags_series_name_idx') {
    throw inputConflict('duplicate-tag-name','このシリーズには同名のタグがあります。');
  }
  if (code === '23505' && constraint === 'common_master_divisions_kind_name_key') {
    throw inputConflict('duplicate-master-name','同じ区分種別に同名の項目があります。');
  }
  if (code === '23514' || code === '22P02') throw new BadRequestException('マスタの入力が不正です。');
  throw error;
}
@Injectable()
export class CommonMastersService implements OnModuleDestroy {
  private readonly pool: Pool | null = process.env.DATABASE_URL
    ? new Pool({ connectionString: process.env.DATABASE_URL, max: 4 }) : null;

  private requirePool(): Pool {
    if (!this.pool) throw new ServiceUnavailableException('PostgreSQLを設定してください。');
    return this.pool;
  }
  private async transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.requirePool().connect();
    try {
      await client.query('BEGIN');
      // Serialize against content-node writes; avoid delete/write reference races.
      await client.query('SELECT pg_advisory_xact_lock(23141029)');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      return translateSql(error);
    } finally { client.release(); }
  }
  async list(type: MasterType,seriesId?: string): Promise<MasterRow[]> {
    const cfg = config(type), pool = this.requirePool();
    const scope = type === 'tags' ? await requireLiveSeries(pool,seriesId) : null;
    const result = await pool.query<StorageRow>(
      `SELECT * FROM ${cfg.table} ${type === 'tags' ? 'WHERE series_id = $1::uuid' : ''} ORDER BY ${cfg.scope}, sort_order, id`,
      type === 'tags' ? [scope] : [],
    );
    return result.rows.map(row => present(type, row));
  }
  async create(type: MasterType, raw: unknown,seriesId?: string): Promise<MasterRow> {
    const cfg = config(type);
    const entry = parse(type, raw);
    return this.transaction(async client => {
      const scope = type === 'tags' ? await requireLiveSeries(client,seriesId) : null;
      const id = randomUUID();
      const result = await client.query<StorageRow>(
        type === 'tags'
          ? `INSERT INTO common_master_tags (id,group_name,name,sort_order,series_id)
             VALUES ($1,$2,$3,$4,$5) RETURNING *`
          : `INSERT INTO common_master_divisions (id,kind,name,sort_order,value)
             VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        type === 'tags'
          ? [id, entry.scope, entry.name, entry.order,scope]
          : [id, entry.scope, entry.name, entry.order, entry.value],
      );
      return present(type, result.rows[0]!);
    });
  }
  private async rowForUpdate(client: PoolClient, type: MasterType, id: string,seriesId?: string): Promise<StorageRow> {
    const cfg = config(type);
    const result = await client.query<StorageRow>(
      `SELECT * FROM ${cfg.table} WHERE id=$1 ${type === 'tags' ? 'AND series_id = $2::uuid' : ''} FOR UPDATE`,
      type === 'tags' ? [validId(id),await requireLiveSeries(client,seriesId)] : [validId(id)],
    );
    if (!result.rows[0]) throw new NotFoundException('マスタ項目が見つかりません。');
    return result.rows[0];
  }
  /** All references to a tag ID, including held public snapshots and private memos. */
  private async referenced(client: PoolClient, tagId: string): Promise<boolean> {
    const result = await client.query<{ exists: boolean }>(`
      SELECT (
        EXISTS (
          SELECT 1 FROM content_nodes n WHERE n.kind='tip' AND n.deleted_at IS NULL
            AND COALESCE((n.draft_content #>> '{details,tagIds}')::jsonb, '[]'::jsonb) ? $1
        ) OR EXISTS (
          SELECT 1 FROM published_snapshots p JOIN content_nodes n ON n.id=p.node_id
          WHERE n.kind='tip' AND n.deleted_at IS NULL
            AND COALESCE((p.snapshot #>> '{details,tagIds}')::jsonb, '[]'::jsonb) ? $1
        ) OR EXISTS (
          SELECT 1 FROM author_memos m WHERE m.deleted_at IS NULL AND m.tags ? $1
        )
      ) AS exists`, [tagId],
    );
    return Boolean(result.rows[0]?.exists);
  }
  async edit(type: MasterType, id: string, raw: unknown,seriesId?: string): Promise<MasterRow> {
    const cfg = config(type), data = body(raw), entry = parse(type, data);
    const expectedRevision = validRevision(data.expectedRevision);
    return this.transaction(async client => {
      const prior = await this.rowForUpdate(client, type, id,seriesId);
      if (prior.revision !== expectedRevision) throw new ConflictException('マスタ項目が更新されています。');
      if (type === 'tags' && prior.name !== entry.name && await this.referenced(client,prior.id)) {
        throw inputConflict('tag-rename-blocked','使用中のタグは改名できません。');
      }
      const result = await client.query<StorageRow>(
        `UPDATE ${cfg.table} SET ${cfg.scope}=$2,name=$3,sort_order=$4,
          ${type === 'tags' ? '' : 'value=$5,'} revision=revision+1,updated_at=NOW()
         WHERE id=$1 RETURNING *`,
        type === 'tags' ? [id,Object.hasOwn(data,'group') ? entry.scope : prior.group_name,entry.name,entry.order]
          : [id,entry.scope,entry.name,entry.order,entry.value],
      );
      return present(type, result.rows[0]!);
    });
  }
  async remove(type: MasterType, id: string, expectedRevision: unknown,seriesId?: string): Promise<{ ok: true }> {
    const cfg = config(type), revision = validRevision(expectedRevision);
    await this.transaction(async client => {
      const prior = await this.rowForUpdate(client,type,id,seriesId);
      const refs = type === 'tags' && await this.referenced(client,prior.id);
      const judgment = deleteAdmission(prior.revision === revision, refs);
      if (judgment === 'conflict') throw new ConflictException('マスタ項目が更新されています。');
      if (judgment === 'referenced') throw inputConflict('tag-delete-blocked','使用中のタグは削除できません。');
      await client.query(`DELETE FROM ${cfg.table} WHERE id=$1`,[id]);
    });
    return { ok: true };
  }
  async onModuleDestroy(): Promise<void> { await this.pool?.end(); }
}
