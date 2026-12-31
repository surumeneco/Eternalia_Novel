import { ServiceUnavailableException } from '@nestjs/common';
import { invalidInput } from './author-input-error';
/**
 * PostgreSQL-backed alpha repository. Draft and published snapshot are separate
 * relations. All mutations are serialized and committed transactionally.
 * No HTTP reader is given this repository's internal draft projection.
 */
import { BadRequestException, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, type PoolClient } from 'pg';
import { duplicateTitleIds, adminEditorAnchorKinds, adminEditorContextDetailKeys, type AdminEditorRead, type AdminEditorNode, matchesAdminEditorEntry, ancestorsOf, publicAncestorsOf, parseTipTagIds, adminGridKinds, adminGridDetailKeys, adminOrderParentKind, authorReferenceProjection, type AuthorReferenceRead, type AuthorReferenceRow, type AdminChapterPreview, type AdminManagementNode, type AdminOrderScope, type AdminGridNode, type Kind, type Content, type Library, type NovelNode, publicScreenPlan, type PublicRead, type PublicReadLibrary, type PublicReadNode, parseTipRelationIds, parseWordMeanings } from '@eternalia/contracts';

type StorageRow = {
  id: string;
  kind: NovelNode['kind'];
  parent_id: string | null;
  sort_order: number;
  draft_content: Content;
  draft_revision: number;
  is_public: boolean;
  public_since: Date | null;
  updated_at: Date;
  draft_updated_at: Date | null;
  created_at: Date | null;
  previous_publication: NovelNode['previous'] | null;
  snapshot: Content | null;
  source_draft_revision: number | null;
  published_parent_id: string | null;
  published_sort_order: number | null;
  published_at: Date | null;
  deleted_at: Date | null;
};

const selectNodes = `
  SELECT n.id, n.kind, n.parent_id, n.sort_order, n.draft_content,
    n.draft_revision, n.is_public, n.public_since, n.updated_at, n.deleted_at, n.draft_updated_at, n.created_at,
    p.previous_publication, p.snapshot, p.source_draft_revision, p.published_at,
    p.parent_id AS published_parent_id, p.sort_order AS published_sort_order
  FROM content_nodes n
  LEFT JOIN published_snapshots p ON p.node_id = n.id
  ORDER BY n.sort_order, n.id`;

// Identify origin words without exposing the rest of the candidate's draft.
const originDefinition = (alias: 'w' | 'n') =>
  `jsonb_path_query_first((${alias}.draft_content #>> '{details,meanings}')::jsonb,
    '$[*].definition ? (@ like_regex "[^[:space:]　]")')`;

function toNode(row: StorageRow): NovelNode {
  return {
    id: row.id,
    kind: row.kind,
    parentId: row.parent_id,
    order: Number(row.sort_order),
    draft: row.draft_content,
    revision: Number(row.draft_revision),
    ...(row.previous_publication ? {previous:row.previous_publication} : {}),
    published: row.snapshot === null || row.source_draft_revision === null || row.published_at === null
      ? null
      : {
          value: row.snapshot,
          sourceRevision: Number(row.source_draft_revision),
          publishedAt: row.published_at.getTime(),
          parentId: row.published_parent_id,
          order: Number(row.published_sort_order),
        },
    isPublic: row.is_public,
    publicSince: row.public_since === null ? null : row.public_since.getTime(),
    updatedAt: row.updated_at.getTime(),
    draftUpdatedAt: row.draft_updated_at === null ? null : row.draft_updated_at.getTime(),
    createdAt: row.created_at?.getTime() ?? null,
    deletedAt: row.deleted_at === null ? null : row.deleted_at.getTime(),
  };
}

async function readFrom(client: Pool | PoolClient): Promise<Library> {
  const result = await client.query<StorageRow>(selectNodes);
  return { nodes: result.rows.map(toNode) };
}

type PublicStorageRow = {
  id:string; kind:Kind; parent_id:string|null; sort_order:number;
  public_since:Date; published_parent_id:string|null; published_sort_order:number; published_at:Date;
  snapshot:NonNullable<PublicReadNode['published']>['value'];
};

// Every selected row is itself public and admitted through its complete
// published ancestry. The same request clock is used for both read phases.
const publicGate = `n.deleted_at IS NULL AND n.is_public AND p.public_since <= $2::timestamptz`;
const publicAncestorsScope = `
  WITH RECURSIVE chain(id,kind,parent_id,origin) AS (
    SELECT n.id,n.kind,p.parent_id,n.id FROM content_nodes n
      JOIN public_editions($2::timestamptz) p ON p.node_id=n.id
      WHERE n.id=ANY($1::uuid[]) AND ${publicGate}
    UNION
    SELECT n.id,n.kind,p.parent_id,c.origin FROM chain c
      JOIN content_nodes n ON n.id=c.parent_id
      JOIN public_editions($2::timestamptz) p ON p.node_id=n.id
      WHERE ${publicGate}
  ), admitted AS (
    SELECT origin FROM chain WHERE kind='series' AND parent_id IS NULL
  ), scope(id,full_content) AS (
    SELECT c.id,bool_or($3='path' OR ($3='item' AND c.id=c.origin))
    FROM chain c JOIN admitted a ON a.origin=c.origin GROUP BY c.id
  )`;
const publicSelection = (fullContent = 'p.snapshot') => `
  SELECT n.id,n.kind,p.parent_id,p.sort_order,p.public_since,
    p.parent_id AS published_parent_id,p.sort_order AS published_sort_order,p.published_at,
    CASE WHEN s.full_content THEN ${fullContent} ELSE
      jsonb_build_object('title',p.snapshot->>'title') ||
      CASE WHEN n.kind='language' THEN jsonb_build_object('details',
        CASE WHEN p.snapshot->'details' ? 'wordClasses' THEN jsonb_build_object('wordClasses',p.snapshot->'details'->'wordClasses')
        ELSE '{}'::jsonb END)
      WHEN n.kind='periodization' THEN jsonb_build_object('details',jsonb_strip_nulls(jsonb_build_object('relativeYears',p.snapshot->'details'->'relativeYears','timelineBase',p.snapshot->'details'->'timelineBase')))
      WHEN n.kind='event' THEN jsonb_build_object('details',jsonb_strip_nulls(jsonb_build_object('year',p.snapshot->'details'->'year')))
      ELSE '{}'::jsonb END END AS snapshot
  FROM scope s JOIN content_nodes n ON n.id=s.id
  JOIN public_editions($2::timestamptz) p ON p.node_id=n.id
  ORDER BY p.sort_order,n.id`;

async function readPublicRows(client:Pool|PoolClient,scope:string,values:unknown[],fullContent?:string):Promise<PublicReadNode[]> {
  const query = scope + publicSelection(fullContent);
  const result=await client.query<PublicStorageRow>(values.length===1 ? query.replaceAll('$2','$1') : query,values);
  return result.rows.map(row=>({id:row.id,kind:row.kind,parentId:row.parent_id,order:Number(row.sort_order),
    isPublic:true,publicSince:row.public_since.getTime(),published:{value:row.snapshot,
      parentId:row.published_parent_id,order:Number(row.published_sort_order),publishedAt:row.published_at.getTime()}}));
}

function publishedReferenceIds(nodes:readonly PublicReadNode[]):string[] {
  const selected=new Set(nodes.map(n=>n.id));const refs=new Set<string>();
  for(const n of nodes){
    const details=n.published?.value.details;
    if(n.kind==='tip'&&details?.relatedTipIds!==undefined)for(const id of parseTipRelationIds(details.relatedTipIds))refs.add(id);
    if(n.kind==='word'&&details?.meanings!==undefined)for(const m of parseWordMeanings(details.meanings))for(const e of m.etymologies){
      if(e.languageId)refs.add(e.languageId);if(e.wordId)refs.add(e.wordId);
    }
  }
  // Database identifiers are canonical lowercase UUIDs. Retain the existing
  // case-sensitive reference resolution and ignore unresolved legacy labels.
  return [...refs].filter(id=>!selected.has(id)&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id));
}

@Injectable()
export class PostgresLibraryService implements OnModuleDestroy {
  private readonly pool: Pool | null = process.env.DATABASE_URL
    ? new Pool({ connectionString: process.env.DATABASE_URL, max: 5 })
    : null;

  get enabled(): boolean { return this.pool !== null; }

  private requirePool(): Pool {
    if (!this.pool) throw new ServiceUnavailableException('PostgreSQLを設定してください。');
    return this.pool;
  }

  async read(): Promise<Library> {
    return readFrom(this.requirePool());
  }

  // Private reader requests use a single consistent statement. Scope document
  // reads to the requested series, including ancestry and cross-item references.
  async readAuthorReader(read:PublicRead):Promise<Library>{
    const id='id' in read ? read.id : null;
    if(id!==null&&!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))return {nodes:[]};
    const scope=id===null?'':`WITH RECURSIVE chain(id,parent_id) AS (
      SELECT id,parent_id FROM content_nodes WHERE id=$1 AND deleted_at IS NULL
      UNION SELECT n.id,n.parent_id FROM content_nodes n JOIN chain c ON n.id=c.parent_id WHERE n.deleted_at IS NULL
    ), scope(id) AS (
      SELECT id FROM chain WHERE parent_id IS NULL
      UNION SELECT n.id FROM content_nodes n JOIN scope s ON n.parent_id=s.id WHERE n.deleted_at IS NULL
    ) `;
    const predicate=read.mode==='series'?" AND n.kind='series'":id===null?'':' AND n.id IN (SELECT id FROM scope)';
    const sql=selectNodes.replace('n.draft_content,',`CASE WHEN n.kind='tip' AND n.draft_content->'details'?'tagIds'
      THEN jsonb_set(n.draft_content,'{details,tags}',to_jsonb(COALESCE((
        SELECT jsonb_agg(t.name ORDER BY k.ord) FROM jsonb_array_elements_text((n.draft_content->'details'->>'tagIds')::jsonb)
        WITH ORDINALITY k(id,ord) JOIN common_master_tags t ON t.id::text=k.id
      ),'[]'::jsonb)::text)) ELSE n.draft_content END AS draft_content,`)
      .replace('ORDER BY n.sort_order','WHERE n.deleted_at IS NULL'+predicate+' ORDER BY n.sort_order');
    const result=await this.requirePool().query<StorageRow>(scope+sql,id===null?[]:[id]);
    return {nodes:result.rows.map(toNode)};
  }

  async readPublic(read:PublicRead,now:number):Promise<PublicReadLibrary> {
    if(!Number.isFinite(now)||('id' in read&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(read.id)))return {nodes:[]};
    const instant=new Date(now);
    if(read.mode==='series'){
      // Root series have no external content references; one statement suffices.
      const nodes=await readPublicRows(this.requirePool(),`
        WITH scope(id,full_content) AS (
          SELECT n.id,true FROM content_nodes n JOIN public_editions($2::timestamptz) p ON p.node_id=n.id
          WHERE n.kind='series' AND p.parent_id IS NULL AND ${publicGate}
        )`,[instant]);
      return {nodes};
    }
    const client=await this.requirePool().connect();
    try {
      // Keep primary documents, visibility and related labels in one snapshot.
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      let nodes:PublicReadNode[];
      if(read.mode==='item'||read.mode==='path'){
        nodes=await readPublicRows(client,publicAncestorsScope,[[read.id],instant,read.mode]);
      }else if(read.mode==='screen'){
        if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(read.targetId)){
          await client.query('COMMIT');return {nodes:[]};
        }
        const anchor=await readPublicRows(client,publicAncestorsScope,[[read.targetId],instant,'screen-anchor']);
        const plan=publicScreenPlan({nodes:anchor},read,now);
        if(!plan){await client.query('COMMIT');return {nodes:[]};}
        const scope=`
          WITH RECURSIVE visible(id,kind,path) AS (
            SELECT n.id,n.kind,ARRAY[n.id] FROM content_nodes n JOIN public_editions($2::timestamptz) p ON p.node_id=n.id
              WHERE n.id=$1::uuid AND ${publicGate}
            UNION ALL
            SELECT n.id,n.kind,v.path||n.id FROM visible v JOIN public_editions($2::timestamptz) p ON p.parent_id=v.id
              JOIN content_nodes n ON n.id=p.node_id
              WHERE n.kind=ANY($3::text[]) AND ${publicGate} AND NOT n.id=ANY(v.path) AND cardinality(v.path)<33
          ), scope(id,full_content) AS (
            SELECT id,kind=ANY($5::text[]) OR (id=$4::uuid AND $6::boolean) FROM visible
          )`;
        // Full snapshot only for the actual detail target. List descriptions
        // carry no chapter pages, related IDs or author-only category presets.
        const screenContent=`CASE WHEN $7='detail' AND n.id=$4::uuid THEN p.snapshot
          WHEN $7='setting-tags' THEN jsonb_strip_nulls(jsonb_build_object('title',p.snapshot->'title',
            'details',jsonb_build_object('tags',p.snapshot->'details'->'tags')))
          ELSE
          jsonb_strip_nulls(jsonb_build_object('title',p.snapshot->'title','body',p.snapshot->'body','details',
            CASE n.kind WHEN 'tip' THEN jsonb_strip_nulls(jsonb_build_object('tags',p.snapshot->'details'->'tags'))
              WHEN 'word' THEN jsonb_strip_nulls(jsonb_build_object('meanings',p.snapshot->'details'->'meanings'))
              WHEN 'event' THEN jsonb_strip_nulls(jsonb_build_object('year',p.snapshot->'details'->'year'))
              WHEN 'language' THEN jsonb_strip_nulls(jsonb_build_object('usagePeriod',p.snapshot->'details'->'usagePeriod',
                'characters',CASE WHEN n.id=$4::uuid THEN p.snapshot->'details'->'characters' END,
                'wordClasses',p.snapshot->'details'->'wordClasses'))
              ELSE '{}'::jsonb END)) END`;
        const scoped=await readPublicRows(client,scope,[plan.rootId,instant,plan.descendants,read.targetId,plan.documents,plan.targetDocument,read.view],screenContent);
        nodes=[...new Map([...anchor,...scoped].map(node=>[node.id,node])).values()];
      }else{
        // Descend only through visible published parents. For recent, rank IDs
        // and timestamps before fetching any snapshot document or label.
        const scope=`
          WITH RECURSIVE visible(id,kind,parent_id,published_at,path) AS (
            SELECT n.id,n.kind,p.parent_id,p.published_at,ARRAY[n.id] FROM content_nodes n
              JOIN public_editions($2::timestamptz) p ON p.node_id=n.id
              WHERE n.kind='series' AND p.parent_id IS NULL AND ($1::uuid IS NULL OR n.id=$1::uuid) AND ${publicGate}
            UNION ALL
            SELECT n.id,n.kind,p.parent_id,p.published_at,v.path||n.id FROM visible v
              JOIN public_editions($2::timestamptz) p ON p.parent_id=v.id JOIN content_nodes n ON n.id=p.node_id
              WHERE ${publicGate} AND NOT n.id=ANY(v.path) AND cardinality(v.path)<33
          ), chosen AS (
            SELECT id,path FROM visible
            WHERE $3='tree' OR kind IN ('chapter','tip','tipSection','word','grammar','event')
            ORDER BY published_at DESC,id LIMIT CASE WHEN $3='recent' THEN 12 ELSE NULL END
          ), scope(id,full_content) AS (
            SELECT member.id,bool_or($3='tree' OR member.id=chosen.id)
            FROM chosen CROSS JOIN LATERAL unnest(chosen.path) AS member(id) GROUP BY member.id
          )`;
        nodes=await readPublicRows(client,scope,[read.mode==='tree'?read.id:null,instant,read.mode]);
      }
      // A timeline detail or recent event may require a sibling base not
      // otherwise in the read plan. Load only public period metadata in
      // the already admitted series, inside the same read snapshot.
      const timelineSeries = [...new Set(nodes.filter(n=>n.kind==='periodization')
        .map(n=>n.published?.parentId??n.parentId).filter((id):id is string=>id!==null))];
      if(timelineSeries.length && read.mode!=='tree' && !(read.mode==='screen'&&read.view==='timeline')){
        const periodScope=`
          WITH scope(id,full_content) AS (
            SELECT n.id,false FROM content_nodes n JOIN public_editions($2::timestamptz) p ON p.node_id=n.id
            WHERE n.kind='periodization' AND p.parent_id=ANY($1::uuid[]) AND ${publicGate}
          )`;
        const present=new Set(nodes.map(n=>n.id));
        for(const period of await readPublicRows(client,periodScope,[timelineSeries,instant])){
          if(!present.has(period.id)){nodes.push(period);present.add(period.id);}
        }
      }
      const refs=publishedReferenceIds(read.mode==='screen'?(read.view==='detail'?nodes.filter(node=>node.id===read.targetId):[]):nodes);
      if(refs.length){
        const present=new Set(nodes.map(n=>n.id));
        for(const ref of await readPublicRows(client,publicAncestorsScope,[refs,instant,'references'])){
          if(!present.has(ref.id)){nodes.push(ref);present.add(ref.id);}
        }
      }
      await client.query('COMMIT');
      return {nodes};
    }catch(error){await client.query('ROLLBACK');throw error;}
    finally{client.release();}
  }

  async readSeriesName(id: string): Promise<string | null> {
    // UUIDs in canonical routes are lower-case, as in the existing ID comparison.
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return null;
    const result = await this.requirePool().query<{ name: string }>(
      "SELECT draft_content->>'title' AS name FROM content_nodes WHERE id=$1::uuid AND kind='series' AND parent_id IS NULL AND deleted_at IS NULL",
      [id],
    );
    return result.rows[0]?.name ?? null;
  }

  async readAdminEditorEntry(seriesId: string, kind: Kind, nodeId: string): Promise<boolean> {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    if (!uuid.test(seriesId) || !uuid.test(nodeId)) return false;
    const result = await this.requirePool().query<{id:string;kind:Kind;parent_id:string|null}>(`
      WITH RECURSIVE chain(id,kind,parent_id) AS (
        SELECT id,kind,parent_id FROM content_nodes
        WHERE id=$1::uuid AND kind::text=$2 AND deleted_at IS NULL
        UNION
        SELECT p.id,p.kind,p.parent_id FROM content_nodes p
        JOIN chain c ON p.id=c.parent_id
        WHERE p.deleted_at IS NULL AND c.kind<>'series'
      ) SELECT id,kind,parent_id FROM chain
    `, [nodeId,kind]);
    return matchesAdminEditorEntry(result.rows.map(row => ({id:row.id,kind:row.kind,parentId:row.parent_id})),seriesId,kind,nodeId);
  }

  // Optional inputs for a new word. The initial editor context still needs only the
  // owning language's classes. Do not load other spellings just to validate glyphs.
  async readWordInput(seriesId:string, languageId:string, part:'characters'|'origins') {
    const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    if (!uuid.test(seriesId) || !uuid.test(languageId)) return null;
    const admission=`
      FROM content_nodes l JOIN content_nodes s ON l.parent_id=s.id
      WHERE s.id=$1::uuid AND s.kind='series' AND s.parent_id IS NULL AND s.deleted_at IS NULL
        AND l.id=$2::uuid AND l.kind='language' AND l.deleted_at IS NULL`;
    if (part==='characters') {
      const result=await this.requirePool().query<{characters:string}>(`
        SELECT COALESCE(l.draft_content->'details'->>'characters','[]') AS characters
        ${admission}`,[seriesId,languageId]);
      return result.rows[0] ?? null;
    }
    const result=await this.requirePool().query<{id:string;parentId:string;title:string;definition:string|null;sort_order:number}>(`
      WITH languages AS (
        SELECT id,parent_id,sort_order,draft_content->>'title' AS title FROM content_nodes
        WHERE kind='language' AND deleted_at IS NULL AND parent_id=$1::uuid
          AND EXISTS(SELECT 1 ${admission})
      ), choices AS (
        SELECT *,NULL::jsonb AS definition FROM languages
        UNION ALL
        SELECT w.id,w.parent_id,w.sort_order,w.draft_content->>'title',${originDefinition('w')} FROM content_nodes w
          JOIN languages l ON w.parent_id=l.id WHERE w.kind='word' AND w.deleted_at IS NULL
      ) SELECT id,parent_id AS "parentId",title,definition,sort_order FROM choices ORDER BY sort_order,id
    `,[seriesId,languageId]);
    if (!result.rows.length) return null;
    // Only ambiguous language names need a position. Deleted languages can leave gaps.
    const languages=result.rows.filter(n=>n.parentId===seriesId)
      .map(({id,title,sort_order})=>({id,title,order:sort_order}));
    const duplicates=duplicateTitleIds(languages,n=>n.title);
    return {origins:result.rows.map(({definition, sort_order, ...choice}) => ({
      ...choice,
      ...(duplicates.has(choice.id) ? {position:sort_order+1} : {}),
      ...(definition ? {definition} : {}),
    }))};
  }

  async readAdminEditorContext(read: AdminEditorRead): Promise<AdminEditorNode[]> {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    const kinds = adminEditorAnchorKinds(read);
    if (!kinds.length || !uuid.test(read.id) || !uuid.test(read.seriesId)) return [];
    // Admission and the scoped projection share one database snapshot. Never
    // select full content for ancestors, choices or the published snapshot.
    const result = await this.requirePool().query<{
      id:string; kind:Kind; parent_id:string|null; sort_order:number; draft_revision:number;
      is_public:boolean; public_since:Date|null; live?:AdminGridNode['live']; draft:AdminEditorNode['draft'];
      published_title:string|null; published_parent_id:string|null; published_at:Date|null;
    }>(`
      WITH RECURSIVE chain(id,kind,parent_id,depth) AS (
        SELECT id,kind,parent_id,1 FROM content_nodes WHERE id=$1::uuid
          AND kind::text=($3::text[])[1] AND deleted_at IS NULL
        UNION ALL
        SELECT p.id,p.kind,p.parent_id,c.depth+1 FROM content_nodes p JOIN chain c ON p.id=c.parent_id
          WHERE p.deleted_at IS NULL AND c.depth<cardinality($3::text[])
            AND p.kind::text=($3::text[])[c.depth+1]
      ), valid AS (
        SELECT id FROM chain WHERE id=$2::uuid AND kind='series' AND parent_id IS NULL
          AND depth=cardinality($3::text[])
      ), published_chain(id,kind,next_parent) AS (
        SELECT n.id,n.kind,p.parent_id FROM content_nodes n JOIN published_snapshots p ON p.node_id=n.id
          WHERE n.id=$1::uuid AND $4='edit' AND EXISTS(SELECT 1 FROM valid)
        UNION
        SELECT n.id,n.kind,CASE WHEN p.node_id IS NULL THEN n.parent_id ELSE p.parent_id END
          FROM published_chain c JOIN content_nodes n ON n.id=c.next_parent
          LEFT JOIN published_snapshots p ON p.node_id=n.id
          WHERE n.deleted_at IS NULL AND c.kind<>'series'
      ), candidate_parents AS (
        SELECT id FROM content_nodes WHERE parent_id=$2::uuid AND deleted_at IS NULL
          AND EXISTS(SELECT 1 FROM valid)
          AND (($5='tip' AND kind='category') OR ($5='word' AND $4='edit' AND kind='language'))
      ), scope(id) AS (
        SELECT id FROM chain WHERE EXISTS(SELECT 1 FROM valid)
        UNION SELECT id FROM published_chain WHERE EXISTS(
          SELECT 1 FROM published_chain WHERE id=$2::uuid AND kind='series' AND next_parent IS NULL)
        UNION SELECT cat.id FROM published_chain c JOIN published_snapshots p ON p.node_id=c.id
          JOIN content_nodes cat ON cat.id=(p.previous_publication #>> '{snapshot,parentId}')::uuid
          WHERE c.kind='tip' AND cat.kind='category' AND cat.parent_id=$2::uuid AND cat.deleted_at IS NULL
        UNION SELECT id FROM content_nodes WHERE kind='periodization' AND parent_id=$2::uuid AND deleted_at IS NULL
          AND $5 IN ('periodization','event') AND EXISTS(SELECT 1 FROM valid)
        UNION SELECT id FROM candidate_parents
        UNION SELECT n.id FROM content_nodes n JOIN candidate_parents c ON n.parent_id=c.id
          WHERE n.deleted_at IS NULL AND (($5='tip' AND n.kind='tip') OR ($5='word' AND n.kind='word'))
        UNION SELECT id FROM content_nodes WHERE deleted_at IS NULL AND parent_id=$1::uuid
          AND $4='edit' AND EXISTS(SELECT 1 FROM valid)
          AND (($5='tip' AND kind='tipSection') OR ($5='language' AND kind='grammar'))
      )
      SELECT n.id,n.kind,n.parent_id,n.sort_order,n.draft_revision,n.is_public,n.public_since,
        CASE WHEN p.previous_publication IS NOT NULL THEN jsonb_build_object(
          'parentId',p.previous_publication #> '{snapshot,parentId}', 'since',p.previous_publication->'since',
          'title',p.previous_publication #>> '{snapshot,value,title}') END AS live,
        CASE WHEN $4='edit' AND n.id=$1::uuid THEN n.draft_content ELSE jsonb_build_object(
          'title',n.draft_content->>'title','details',
          CASE WHEN $5='word' AND n.kind='word'
            THEN jsonb_strip_nulls(jsonb_build_object('definition',${originDefinition('n')}))
          WHEN n.id=(SELECT id FROM chain WHERE depth=CASE WHEN $4='edit' THEN 2 ELSE 1 END)
            OR ($5 IN ('periodization','event') AND n.kind='periodization' AND n.parent_id=$2::uuid)
            THEN COALESCE((SELECT jsonb_object_agg(key,n.draft_content->'details'->key)
              FROM unnest($6::text[]) AS keys(key) WHERE n.draft_content->'details' ? key),'{}'::jsonb)
            ELSE '{}'::jsonb END) END AS draft,
        p.snapshot->>'title' AS published_title,p.parent_id AS published_parent_id,p.published_at
      FROM scope JOIN content_nodes n ON n.id=scope.id
      LEFT JOIN published_snapshots p ON p.node_id=n.id ORDER BY n.sort_order,n.id
    `,[read.id,read.seriesId,kinds,read.mode,read.kind,adminEditorContextDetailKeys(read)]);
    return result.rows.map(n=>({
      id:n.id,kind:n.kind,parentId:n.parent_id,order:Number(n.sort_order),revision:Number(n.draft_revision),
      ...(n.live ? {live:n.live} : {}),isPublic:n.is_public,publicSince:n.public_since?.getTime()??null,draft:n.draft,
      ...(read.mode==='edit'&&n.id===read.id?{editable:true as const}:{}),
      published:n.published_title===null||n.published_at===null?null:
        {value:{title:n.published_title},parentId:n.published_parent_id,publishedAt:n.published_at.getTime()},
    }));
  }

  async readAdminGrid(target: Kind, seriesId: string | null): Promise<AdminGridNode[]> {
    if (seriesId !== null && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(seriesId)) return [];
    const kinds = adminGridKinds(target);
    const detailKeys = Object.fromEntries(kinds.map(kind => [kind, adminGridDetailKeys(kind, target)]));
    // Category moves stay within one series; the published parent comes
    // from the snapshot, not the draft hierarchy.
    const result = await this.requirePool().query<{
      id:string; kind:Kind; parent_id:string|null; sort_order:number; title:string;
      details:Record<string,string>; published_title:string|null;
      published_parent_id:string|null; published_at:Date|null;
      is_public:boolean; public_since:Date|null; live?:AdminGridNode['live']; draft_updated_at:Date|null; created_at:Date|null;
    }>(`
      WITH RECURSIVE scope(id) AS (
        SELECT id FROM content_nodes
          WHERE kind='series' AND parent_id IS NULL AND deleted_at IS NULL
            AND ($2::uuid IS NULL OR id=$2::uuid)
        UNION
        SELECT child.id FROM content_nodes child JOIN scope ON child.parent_id=scope.id
          WHERE $2::uuid IS NOT NULL AND child.deleted_at IS NULL AND child.kind::text=ANY($1::text[])
      )
      SELECT n.id,n.kind,n.parent_id,n.sort_order,n.draft_content->>'title' AS title,
        COALESCE((SELECT jsonb_object_agg(key,n.draft_content->'details'->key)
          FROM jsonb_array_elements_text($3::jsonb->n.kind::text) AS keys(key)
          WHERE n.draft_content->'details' ? key),'{}'::jsonb) AS details,
        p.snapshot->>'title' AS published_title,p.parent_id AS published_parent_id,p.published_at,
        n.is_public,n.public_since,
        CASE WHEN p.previous_publication IS NOT NULL THEN jsonb_build_object(
          'parentId',p.previous_publication #> '{snapshot,parentId}', 'since',p.previous_publication->'since',
          'title',p.previous_publication #>> '{snapshot,value,title}') END AS live,n.draft_updated_at,n.created_at
      FROM scope JOIN content_nodes n ON n.id=scope.id
      LEFT JOIN published_snapshots p ON p.node_id=n.id
      ORDER BY n.sort_order,n.id
    `, [kinds,seriesId,JSON.stringify(detailKeys)]);
    return result.rows.map(n => ({
      id:n.id,kind:n.kind,parentId:n.parent_id,order:Number(n.sort_order),
      draft:{title:n.title,details:n.details},
      published:n.published_title===null || n.published_at===null ? null :
        {value:{title:n.published_title},parentId:n.published_parent_id,publishedAt:n.published_at.getTime()},
      ...(n.live ? {live:n.live} : {}),isPublic:n.is_public,publicSince:n.public_since?.getTime() ?? null,draftUpdatedAt:n.draft_updated_at?.getTime() ?? null,createdAt:n.created_at?.getTime() ?? null,
    }));
  }

  async readAdminManagement(seriesId: string | null, order?: AdminOrderScope): Promise<AdminManagementNode[]> {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    if (seriesId !== null && !uuid.test(seriesId)) return [];
    let scope: string;
    let values: (string | null)[];
    if (order && order.kind !== 'series') {
      if (seriesId === null || !order.parentId || !uuid.test(order.parentId)) return [];
      // Start at the selected parent, walk only its ancestors, and require
      // the exact root series before including its same-kind children.
      scope = `
        WITH RECURSIVE chain(id,parent_id,kind) AS (
          SELECT id,parent_id,kind FROM content_nodes
            WHERE id=$1::uuid AND kind::text=$2 AND deleted_at IS NULL
          UNION
          SELECT n.id,n.parent_id,n.kind FROM content_nodes n JOIN chain c ON n.id=c.parent_id
            WHERE n.deleted_at IS NULL
        ), valid AS (
          SELECT id FROM chain WHERE id=$3::uuid AND kind='series' AND parent_id IS NULL
        ), scope(id) AS (
          SELECT id FROM chain WHERE EXISTS (SELECT 1 FROM valid)
          UNION
          SELECT id FROM content_nodes WHERE parent_id=$1::uuid AND kind::text=$4
            AND deleted_at IS NULL AND EXISTS (SELECT 1 FROM valid)
        )`;
      values = [order.parentId,adminOrderParentKind(order.kind),seriesId,order.kind];
    } else {
      // Publication needs every active node of a single series. The root
      // order list has no series ID and therefore contains only root rows.
      scope = `
        WITH RECURSIVE scope(id) AS (
          SELECT id FROM content_nodes WHERE kind='series' AND parent_id IS NULL AND deleted_at IS NULL
            AND ($1::uuid IS NULL OR id=$1::uuid)
          UNION
          SELECT n.id FROM content_nodes n JOIN scope s ON n.parent_id=s.id
            WHERE $1::uuid IS NOT NULL AND n.deleted_at IS NULL
        )`;
      values = [seriesId];
    }
    const result = await this.requirePool().query<{
      id:string; kind:Kind; parent_id:string|null; sort_order:number; draft_revision:number; title:string;
      published_title:string|null; published_parent_id:string|null; published_at:Date|null;
      is_public:boolean; public_since:Date|null; live?:AdminGridNode['live'];
    }>(scope + `
      SELECT n.id,n.kind,n.parent_id,n.sort_order,n.draft_revision,n.draft_content->>'title' AS title,
        p.snapshot->>'title' AS published_title,p.parent_id AS published_parent_id,p.published_at,
        n.is_public,n.public_since,
        CASE WHEN p.previous_publication IS NOT NULL THEN jsonb_build_object(
          'parentId',p.previous_publication #> '{snapshot,parentId}', 'since',p.previous_publication->'since',
          'title',p.previous_publication #>> '{snapshot,value,title}') END AS live
      FROM scope JOIN content_nodes n ON n.id=scope.id
      LEFT JOIN published_snapshots p ON p.node_id=n.id
      ORDER BY n.sort_order,n.id
    `, values);
    return result.rows.map(n => ({
      id:n.id,kind:n.kind,parentId:n.parent_id,order:Number(n.sort_order),revision:Number(n.draft_revision),
      draft:{title:n.title},
      published:n.published_title===null||n.published_at===null?null:
        {value:{title:n.published_title},parentId:n.published_parent_id,publishedAt:n.published_at.getTime()},
      ...(n.live ? {live:n.live} : {}),isPublic:n.is_public,publicSince:n.public_since?.getTime()??null,
    }));
  }

  async readAdminChapterPreview(seriesId: string, chapterId: string): Promise<AdminChapterPreview | null> {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    if (!uuid.test(seriesId) || !uuid.test(chapterId)) return null;
    const result = await this.requirePool().query<{series_title:string;title:string;body:string;pages:string[]|null}>(`
      SELECT series.draft_content->>'title' AS series_title,
        chapter.draft_content->>'title' AS title,
        chapter.draft_content->>'body' AS body, chapter.draft_content->'pages' AS pages
      FROM content_nodes chapter
      JOIN content_nodes part ON part.id=chapter.parent_id AND part.kind='part' AND part.deleted_at IS NULL
      JOIN content_nodes volume ON volume.id=part.parent_id AND volume.kind='volume' AND volume.deleted_at IS NULL
      JOIN content_nodes series ON series.id=volume.parent_id AND series.kind='series'
        AND series.parent_id IS NULL AND series.deleted_at IS NULL
      WHERE chapter.id=$2::uuid AND chapter.kind='chapter' AND chapter.deleted_at IS NULL
        AND series.id=$1::uuid
    `, [seriesId,chapterId]);
    const row = result.rows[0];
    return row ? {seriesId,seriesTitle:row.series_title,chapterId,draft:{title:row.title,body:row.body,
      ...(row.pages===null?{}:{pages:row.pages})}} : null;
  }

  async readAuthorReferenceRows(seriesId:string,read:AuthorReferenceRead):Promise<AuthorReferenceRow[]> {
    const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    if(!uuid.test(seriesId)||(read.mode==='detail'&&!uuid.test(read.id)))return [];
    const labels=read.mode==='labels'?read.ids.filter(id=>uuid.test(id)):[];
    if(read.mode==='labels'&&!labels.length)return [];
    const plan=authorReferenceProjection(read);
    const result=await this.requirePool().query<{
      id:string;kind:Kind;parent_id:string|null;sort_order:number;title:string;body:string;
      details:Record<string,string>;has_snapshot:boolean;
    }>(`
      WITH RECURSIVE scope(id,kind,parent_id) AS (
        SELECT id,kind,parent_id FROM content_nodes
          WHERE id=$1::uuid AND kind='series' AND parent_id IS NULL AND deleted_at IS NULL
        UNION
        SELECT n.id,n.kind,n.parent_id FROM content_nodes n JOIN scope s ON n.parent_id=s.id
          WHERE n.deleted_at IS NULL AND n.kind::text=ANY($2::text[])
      ), target AS (
        SELECT id,kind,parent_id FROM scope WHERE id=$5::uuid AND kind::text=$6
      )
      SELECT n.id,n.kind,n.parent_id,n.sort_order,n.draft_content->>'title' AS title,
        CASE WHEN n.kind::text=ANY($3::text[]) THEN COALESCE(n.draft_content->>'body','') ELSE '' END AS body,
        COALESCE((SELECT jsonb_object_agg(key,n.draft_content->'details'->key)
          FROM jsonb_array_elements_text(COALESCE($4::jsonb->n.kind::text,'[]'::jsonb)) AS keys(key)
          WHERE n.draft_content->'details' ? key),'{}'::jsonb) AS details,
        ($7='detail' AND n.id=$5::uuid AND EXISTS(SELECT 1 FROM published_snapshots p WHERE p.node_id=n.id)) IS TRUE AS has_snapshot
      FROM scope s JOIN content_nodes n ON n.id=s.id
      WHERE $7='search' OR ($7='labels' AND n.id=ANY($8::uuid[])) OR
        ($7='detail' AND EXISTS(SELECT 1 FROM target t WHERE n.id=t.id OR n.id=t.parent_id OR
          (t.kind='tip' AND n.kind='tipSection' AND n.parent_id=t.id) OR
          (t.kind IN ('periodization','event') AND n.kind='periodization' AND n.draft_content->'details'->>'timelineBase'='true'))) 
      ORDER BY n.sort_order,n.id
    `,[seriesId,plan.scopeKinds,plan.bodyKinds,JSON.stringify(plan.detailKeys),read.mode==='detail'?read.id:null,read.kind,read.mode,labels]);
    return result.rows.map(n=>({id:n.id,kind:n.kind,parentId:n.parent_id,order:Number(n.sort_order),title:n.title,
      body:n.body,details:n.details,hasSnapshot:n.has_snapshot}));
  }

  async mutate(transform: (previous: Library) => Library): Promise<Library> {
    const client = await this.requirePool().connect();
    try {
      await client.query('BEGIN');
      // Small single-author alpha: a transaction-scoped lock serializes library writes.
      await client.query('SELECT pg_advisory_xact_lock(23141029)');
      const previous = await readFrom(client);
      const next = transform(previous);
      const before = new Map(previous.nodes.map(node => [node.id, node]));
      for (const node of next.nodes) {
        if (node.kind !== 'series' || node.deletedAt == null || before.get(node.id)?.deletedAt != null) continue;
        const active = await client.query('SELECT 1 FROM author_memos WHERE series_id=$1 AND deleted_at IS NULL LIMIT 1',[node.id]);
        if (active.rowCount) throw new BadRequestException('メモが残っているシリーズは削除できません。');
        const tags = await client.query('SELECT 1 FROM common_master_tags WHERE series_id=$1 LIMIT 1',[node.id]);
        if (tags.rowCount) throw new BadRequestException('タグが残っているシリーズは削除できません。');
      }
      // Tag IDs are authoritative for author edits. Public display labels are frozen
      // when the author explicitly publishes, not when a catalog entry changes.
      // This shares the transaction/advisory lock with catalog modifications.
      for (const node of next.nodes) {
        if (node.kind !== 'tip' || node.deletedAt != null) continue;
        const prior = before.get(node.id);
        const draftChanged = !prior || JSON.stringify(prior.draft) !== JSON.stringify(node.draft);
        // An explicit reorder changes only the snapshot position. It must not
        // refresh frozen public tag labels from the current catalog.
        const publicationContent = (snapshot: NovelNode['published']) => snapshot && ({
          value: snapshot.value, sourceRevision: snapshot.sourceRevision,
          publishedAt: snapshot.publishedAt, parentId: snapshot.parentId,
        });
        const publicationChanged = JSON.stringify(publicationContent(prior?.published ?? null)) !==
          JSON.stringify(publicationContent(node.published));
        if (!draftChanged && !publicationChanged) continue;
        const draftIds = parseTipTagIds(node.draft.details.tagIds ?? '[]');
        const publishedIds = publicationChanged && node.published
          ? parseTipTagIds(node.published.value.details.tagIds ?? '[]') : [];
        const requested = [...new Set([...draftIds, ...publishedIds])];
        const names = new Map<string, string>();
        if (requested.length) {
          const retained=parseTipTagIds(prior?.draft.details.tagIds ?? '[]');
          const records = await client.query<{ id: string; name: string; series_id: string }>(
            `SELECT id,name,series_id FROM common_master_tags WHERE id=ANY($1::uuid[])
              AND (group_name='tip' OR (group_name IS NULL AND id=ANY($2::uuid[])))`, [requested,retained]);
          const draftSeries = ancestorsOf(next,node.id)[0]?.id;
          const publishedSeries = publishedIds.length ? publicAncestorsOf(next,node.id)[0]?.id : undefined;
          if (records.rows.some(tag =>
            (draftIds.includes(tag.id) && tag.series_id !== draftSeries) ||
            (publishedIds.includes(tag.id) && tag.series_id !== publishedSeries))) {
            throw invalidInput('tag-unavailable','タグは同一シリーズから選択してください。');
          }
          for (const record of records.rows) names.set(record.id, record.name);
          if (names.size !== requested.length) {
            throw invalidInput('tag-unavailable','未登録のタグIDは設定に指定できません。');
          }
        }
        if (publicationChanged && node.published) {
          const values = node.published.value.details;
          // A reader receives the label snapshot, not internal Tag IDs.
          if (values.tagIds !== undefined) {
            values.tags = JSON.stringify(publishedIds.map(id => names.get(id)!));
          }
        }
      }
      for (const node of next.nodes) {
        const prior = before.get(node.id);
        if (prior && JSON.stringify(prior) === JSON.stringify(node)) continue;
        await client.query(`
          INSERT INTO content_nodes (
            id,kind,parent_id,sort_order,draft_content,draft_revision,
            is_public,public_since,updated_at,deleted_at,draft_updated_at,created_at
          ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12)
          ON CONFLICT (id) DO UPDATE SET
            kind=EXCLUDED.kind,parent_id=EXCLUDED.parent_id,
            sort_order=EXCLUDED.sort_order,draft_content=EXCLUDED.draft_content,
            draft_revision=EXCLUDED.draft_revision,is_public=EXCLUDED.is_public,
            public_since=EXCLUDED.public_since,updated_at=EXCLUDED.updated_at,
            deleted_at=EXCLUDED.deleted_at,draft_updated_at=EXCLUDED.draft_updated_at
        `, [
          node.id, node.kind, node.parentId, node.order, JSON.stringify(node.draft),
          node.revision, node.isPublic,
          node.publicSince === null ? null : new Date(node.publicSince),
          new Date(node.updatedAt),
          node.deletedAt == null ? null : new Date(node.deletedAt),
          node.draftUpdatedAt == null ? null : new Date(node.draftUpdatedAt),
          node.createdAt == null ? null : new Date(node.createdAt),
        ]);
        if (node.published) {
          const snapshot = node.published;
          await client.query(`
            INSERT INTO published_snapshots (node_id,source_draft_revision,snapshot,published_at,parent_id,sort_order,previous_publication)
            VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7::jsonb)
            ON CONFLICT (node_id) DO UPDATE SET
              source_draft_revision=EXCLUDED.source_draft_revision,
              previous_publication=EXCLUDED.previous_publication,
              snapshot=EXCLUDED.snapshot,published_at=EXCLUDED.published_at,
              parent_id=EXCLUDED.parent_id,sort_order=EXCLUDED.sort_order
          `, [node.id,snapshot.sourceRevision,JSON.stringify(snapshot.value),new Date(snapshot.publishedAt),snapshot.parentId !== undefined ? snapshot.parentId : node.parentId,snapshot.order ?? node.order,node.previous ?? null]);
        } else if (prior?.published) {
          await client.query('DELETE FROM published_snapshots WHERE node_id=$1', [node.id]);
        }
      }
      await client.query('COMMIT');
      return next;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }
}
