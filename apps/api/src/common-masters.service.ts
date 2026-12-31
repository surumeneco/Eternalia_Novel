import { inputConflict, invalidInput } from './author-input-error';
import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
  OnModuleDestroy, ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import type { TagUsage } from '@eternalia/contracts';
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
  if (typeof value !== 'string' || !value.trim()) {
    if (field==='group') throw invalidInput('invalid-tag-group','用途は設定かメモを選択してください。');
    if (field==='kind') throw invalidInput('invalid-division-kind','区分種別を入力してください。');
    throw invalidInput('master-name-required','名称を入力してください。');
  }
  return value.trim();
}
function validOrder(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) {
    throw invalidInput('invalid-master-order','表示順は0以上の整数です。');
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
    : validString(data.group, 'group');
  if (type==='tags' && scope!=='tip' && scope!=='memo') {
    throw invalidInput('invalid-tag-group','用途は設定かメモを選択してください。');
  }
  const name = validString(data.name, 'name');
  const order = validOrder(data.order);
  const value = type === 'classifications'
    ? (typeof data.value === 'string' ? data.value : null)
    : undefined;
  if (value === null) throw invalidInput('invalid-division-value','区分値を文字列で指定してください。');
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
  if (code === '23P01' && constraint === 'common_master_tags_series_name_idx') {
    throw inputConflict('duplicate-tag-name','同じ用途に同名のタグがあります。');
  }
  if (code === '23P01' && constraint === 'common_master_divisions_kind_name_key') {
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
  private async usage(client: PoolClient, tag: StorageRow) {
    // Keep the global reference guard. Only disclose labels from the admitted series.
    const result = await client.query<TagUsage & { in_scope: boolean }>(`
      WITH tips AS (
        SELECT 'tip' AS kind, n.draft_content->>'title' AS title, c.draft_content->>'title' AS category,
          COALESCE((n.draft_content #>> '{details,tagIds}')::jsonb ? $1, false) AS draft,
          COALESCE((p.snapshot #>> '{details,tagIds}')::jsonb ? $1, false) OR
            COALESCE(n.public_since > now() AND
              (p.previous_publication #>> '{snapshot,value,details,tagIds}')::jsonb ? $1, false) AS published,
          c.parent_id=$2::uuid AND c.deleted_at IS NULL AS in_scope
        FROM content_nodes n LEFT JOIN content_nodes c ON c.id=n.parent_id AND c.kind='category'
        LEFT JOIN published_snapshots p ON p.node_id=n.id
        WHERE n.kind='tip' AND n.deleted_at IS NULL
      )
      SELECT * FROM tips WHERE draft OR published
      UNION ALL
      SELECT 'memo', m.title, NULL, false, false, m.series_id=$2::uuid FROM author_memos m
      WHERE m.deleted_at IS NULL AND m.tags ? $1
      ORDER BY kind, category, title`, [tag.id, tag.series_id]);
    return {
      tip: result.rows.some(row => row.kind === 'tip'),
      memo: result.rows.some(row => row.kind === 'memo'),
      references: result.rows.flatMap(({in_scope, ...item}) => in_scope ? [item] : []),
    };
  }
  private blocked(action: 'rename' | 'delete', references: TagUsage[]) {
    return new ConflictException({
      statusCode:409, error:'Conflict', code:'tag-' + action + '-blocked', references,
      message:action==='rename' ? '使用中のタグは改名できません。' : '使用中のタグは削除できません。',
    });
  }
  // The ordinary revision guard and transaction lock cover both halves. A
  // duplicate name aborts the entire operation before any references escape.
  private async assign(client:PoolClient, prior:StorageRow, purpose:string) {
    if(prior.group_name===purpose)return;
    const used=await this.usage(client,prior);
    const other=purpose==='tip'?'memo':'tip';
    if(!used[other])return;
    if(prior.group_name || !used.tip || !used.memo)
      throw invalidInput('invalid-tag-group','使用先と一致する用途を選択してください。');
    const otherId=randomUUID();
    await client.query(`INSERT INTO common_master_tags(id,series_id,group_name,name,sort_order)
      VALUES($1,$2,$3,$4,$5)`,[otherId,prior.series_id,other,prior.name,prior.sort_order]);
    const args=[prior.id,otherId,prior.series_id];
    if(other==='memo'){
      await client.query(`UPDATE author_memos SET
        tags=replace(tags::text, to_jsonb($1::text)::text, to_jsonb($2::text)::text)::jsonb,
        revision=revision+1,updated_at=now()
        WHERE series_id=$3 AND tags ? $1::text`,args);
      return;
    }
    await client.query(`UPDATE content_nodes t SET
      draft_content=replace_tip_tag(t.draft_content,$1,$2),draft_revision=t.draft_revision+1
      FROM content_nodes c WHERE t.kind='tip' AND t.parent_id=c.id AND c.parent_id=$3
      AND (t.draft_content #>> '{details,tagIds}')::jsonb ? $1`,args);
    // Do not refresh publication text, tag names, dates or ordering.
    await client.query(`UPDATE published_snapshots p SET
      snapshot=replace_tip_tag(p.snapshot,$1,$2),
      previous_publication=CASE WHEN (p.previous_publication #>> '{snapshot,value,details,tagIds}')::jsonb ? $1
        THEN jsonb_set(p.previous_publication,'{snapshot,value}',
             replace_tip_tag(p.previous_publication #> '{snapshot,value}',$1,$2))
        ELSE p.previous_publication END
      FROM content_nodes t JOIN content_nodes c ON t.parent_id=c.id
      WHERE p.node_id=t.id AND t.kind='tip' AND c.parent_id=$3
      AND ((p.snapshot #>> '{details,tagIds}')::jsonb ? $1 OR
           (p.previous_publication #>> '{snapshot,value,details,tagIds}')::jsonb ? $1)`,args);
  }
  async edit(type: MasterType, id: string, raw: unknown,seriesId?: string): Promise<MasterRow> {
    const cfg = config(type), data = body(raw), entry = parse(type, data);
    const expectedRevision = validRevision(data.expectedRevision);
    return this.transaction(async client => {
      const prior = await this.rowForUpdate(client, type, id,seriesId);
      if (prior.revision !== expectedRevision) throw new ConflictException('マスタ項目が更新されています。');
      // Legacy names may include padding. Changing only the purpose or
      // order must preserve the original label and every frozen reference.
      const name = type === 'tags' && prior.name.trim() === entry.name ? prior.name : entry.name;
      if (type === 'tags' && prior.name !== name) {
        const used = await this.usage(client,prior);
        if (used.tip || used.memo) throw this.blocked('rename', used.references);
      }
      if(type==='tags')await this.assign(client,prior,entry.scope);
      const result = await client.query<StorageRow>(
        `UPDATE ${cfg.table} SET ${cfg.scope}=$2,name=$3,sort_order=$4,
          ${type === 'tags' ? '' : 'value=$5,'} revision=revision+1,updated_at=NOW()
         WHERE id=$1 RETURNING *`,
        type === 'tags' ? [id,entry.scope,name,entry.order]
          : [id,entry.scope,entry.name,entry.order,entry.value],
      );
      return present(type, result.rows[0]!);
    });
  }
  async remove(type: MasterType, id: string, expectedRevision: unknown,seriesId?: string): Promise<{ ok: true }> {
    const cfg = config(type), revision = validRevision(expectedRevision);
    await this.transaction(async client => {
      const prior = await this.rowForUpdate(client,type,id,seriesId);
      const used = type === 'tags' ? await this.usage(client,prior) : null;
      const judgment = deleteAdmission(prior.revision === revision, !!(used?.tip || used?.memo));
      if (judgment === 'conflict') throw new ConflictException('マスタ項目が更新されています。');
      if (judgment === 'referenced') throw this.blocked('delete', used?.references ?? []);
      await client.query(`DELETE FROM ${cfg.table} WHERE id=$1`,[id]);
    });
    return { ok: true };
  }
  async onModuleDestroy(): Promise<void> { await this.pool?.end(); }
}
