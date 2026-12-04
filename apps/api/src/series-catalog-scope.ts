import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Pool, PoolClient } from 'pg';

/** An omitted scope addresses only legacy, unassigned records during cutover. */
export async function requireLiveSeries(client: Pool | PoolClient, seriesId?: string): Promise<string | null> {
  if (seriesId === undefined) return null;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seriesId)) {
    throw new BadRequestException('シリーズIDが不正です。');
  }
  const result = await client.query<{id: string}>(
    "SELECT id FROM content_nodes WHERE id=$1 AND kind='series' AND deleted_at IS NULL", [seriesId]);
  if (!result.rows[0]) throw new NotFoundException('シリーズが見つかりません。');
  return result.rows[0].id;
}
