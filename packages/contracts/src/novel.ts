import { rejectAuthorInput, type AuthorInputCode } from './author-input.js';
/**
 * Local alpha domain model. This code is exploratory / NOT a CAT-generated
 * normative implementation or proof. Pure functions are shared by the alpha
 * preview and the future Nuxt/Nest/PostgreSQL implementation.
 */
import { checkDraftDetails } from './draft-details.js';
import { canReadPublished } from './publication.js';
import { joinChapterPages, pagesForChapter, validateChapterPages, PAGE_MARKER } from './manuscript-pages.js';
import { parseWordMeanings, type WordMeaning } from './word-meanings.js';
import { parseTipTags, parseTipTagIds, parseTipRelationIds } from './tip-links.js';
import { parseLanguageCharacters, parseLanguageWordClasses } from './language-structure.js';
import { isRegisteredCreateWordPartOfSpeech } from './word-pos-create-policy.js';
import { publishedWordClassName } from './word-pos-reference.js';
import { parseRelativeYear, timelineYearIn } from './timeline.js';
import { hasSameLanguageSpellingCollision } from './spelling-collision.js';

export const kinds = [
  'series', 'volume', 'part', 'chapter', 'category', 'tip', 'tipSection',
  'language', 'word', 'grammar', 'periodization', 'event',
] as const;
export type Kind = (typeof kinds)[number];
export type Details = Record<string, string>;
export function hasIndependentBody(kind:Kind): boolean {
  return kind !== 'category' && kind !== 'word';
}
export interface Content { title: string; body?: string; details: Details; pages?: string[]; /** Server-owned spelling labels keyed by meaning/origin IDs. */ etymologySpellings?: Record<string, string>; }
export interface Snapshot { value: Content; sourceRevision: number; publishedAt: number; parentId?: string | null; order?: number; }
export interface NovelNode {
  id: string;
  kind: Kind;
  parentId: string | null;
  order: number;
  draft: Content;
  revision: number;
  published: Snapshot | null;
  /** The outgoing edition is readable only until the scheduled snapshot starts. */
  previous?: { snapshot: Snapshot; since: number };
  isPublic: boolean;
  publicSince: number | null;
  updatedAt: number;
  /** Original creation time; legacy records may lack a reliable value. */
  createdAt?: number | null;
  /** Last saved draft content, null when the historical time is not recorded. */
  draftUpdatedAt: number | null;
  deletedAt?: number | null;
}
export interface Library { nodes: NovelNode[]; }
/** A public read carries no author draft or revision. Reference/ancestor rows
 * may be label-only; they can prove visibility but are not readable documents. */
export interface PublicReadNode extends Pick<NovelNode,'id'|'kind'|'parentId'|'order'|'isPublic'|'publicSince'|'deletedAt'|'previous'> {
  published: (Pick<Snapshot,'publishedAt'|'parentId'|'order'> & {
    value: Pick<Content,'title'> & Partial<Omit<Content,'title'>>;
  }) | null;
}
export interface PublicReadLibrary<T extends PublicReadNode = PublicReadNode> { nodes: T[]; }
export const publicScreenViews = ['stories','settings','setting-tags','dictionaries','timeline','detail'] as const;
export type PublicScreenView = typeof publicScreenViews[number];
export type PublicScreenRead = { mode:'screen'; id:string; view:PublicScreenView; targetId:string };
export type PublicRead = { mode:'series'|'recent' } | { mode:'item'|'path'|'tree'; id:string } | PublicScreenRead;

export interface ReaderNode { id: string; kind: Kind; parentId: string | null; order: number; content: Content; /** Configured own publication start, not historical first publication. */ publicSince: number; publishedAt: number; seriesId?: string; }
export type ReaderScreenNode = Omit<ReaderNode,'content'> & { content: Pick<Content,'title'|'details'> & Partial<Pick<Content,'body'|'pages'>> };
/** Recent-feed metadata comes only from the effective public path and snapshot. */
export interface RecentReaderNode extends ReaderNode {
  seriesId: string;
  seriesTitle: string;
}
export interface DomainError { code: 'bad-request' | 'not-found' | 'conflict' | 'duplicate-spelling'; message: string; existingWordId?: string; reason?: AuthorInputCode; }
const parentKinds: Record<Kind, Kind | null> = {
  series: null, volume: 'series', part: 'volume', chapter: 'part',
  category: 'series', tip: 'category', tipSection: 'tip',
  language: 'series', word: 'language', grammar: 'language',
  periodization: 'series', event: 'periodization',
};

/** Validate the canonical edit target using active ancestry metadata only. */
export function matchesAdminEditorEntry(nodes: readonly Pick<NovelNode,'id'|'kind'|'parentId'|'deletedAt'>[],
  seriesId: string, kind: Kind, nodeId: string): boolean {
  const active = new Map(nodes.filter(n => n.deletedAt == null).map(n => [n.id,n]));
  let node = active.get(nodeId);
  for (let expected: Kind | null = kind; expected !== null; expected = parentKinds[expected]) {
    if (!node || node.kind !== expected) return false;
    if (expected === 'series') return node.id === seriesId && node.parentId === null;
    node = node.parentId === null ? undefined : active.get(node.parentId);
  }
  return false;
}

/** Author grid read model: deliberately not an editable Content/Snapshot. */
export interface AdminGridNode extends Pick<NovelNode, 'id'|'kind'|'parentId'|'order'|'isPublic'|'publicSince'|'draftUpdatedAt'> {
  createdAt: number | null;
  draft: Pick<Content, 'title'|'details'>;
  live?: {parentId:string|null; since:number; title:string};
  published: { value: Pick<Content,'title'>; parentId?: string | null; publishedAt: number } | null;
}

/** Required row kinds, including hierarchy and category count inputs. */
export function adminGridKinds(target: Kind): Kind[] {
  const result: Kind[] = [];
  for (let kind: Kind | null = target; kind !== null; kind = parentKinds[kind]) result.push(kind);
  if (target === 'category') result.push('tip');
  return result;
}
export function adminGridDetailKeys(kind: Kind, target: Kind): readonly string[] {
  if (kind === 'word') return ['meanings'];
  if (kind === 'tip' && target === 'tip') return ['tagIds', 'tags'];
  if (kind === 'language') return target === 'word' ? ['characters','wordClasses'] : target === 'language' ? ['usagePeriod'] : [];
  if (kind === 'periodization') return ['relativeYears','timelineBase'];
  if (kind === 'event') return ['year'];
  return [];
}

/** Only the legacy read-only preview needs in-memory scope/projection. */
export function projectAdminGrid(library: Library, target: Kind, seriesId: string | null): AdminGridNode[] {
  const allowed = new Set(adminGridKinds(target));
  const nodes = library.nodes.filter(n => n.deletedAt == null && allowed.has(n.kind));
  const scope = new Set(nodes.filter(n => n.kind === 'series' && n.parentId === null &&
    (seriesId === null || n.id === seriesId)).map(n => n.id));
  if (seriesId !== null) {
    let changed = true;
    while (changed) {
      changed = false;
      for (const n of nodes) if (n.parentId && scope.has(n.parentId) && !scope.has(n.id)) {
        scope.add(n.id); changed = true;
      }
    }
  }
  return nodes.filter(n => scope.has(n.id)).map(n => ({
    id:n.id,kind:n.kind,parentId:n.parentId,order:n.order,
    draft:{title:n.draft.title,details:Object.fromEntries(adminGridDetailKeys(n.kind,target).flatMap(key => {
      const value = n.draft.details[key];
      return value === undefined ? [] : [[key, value] as const];
    }))},
    published:n.published ? {value:{title:n.published.value.title},parentId:n.published.parentId,publishedAt:n.published.publishedAt} : null,
    isPublic:n.isPublic,publicSince:n.publicSince,
    ...(n.previous ? {live:{parentId:n.previous.snapshot.parentId ?? null,since:n.previous.since,title:n.previous.snapshot.value.title}} : {}),draftUpdatedAt:n.draftUpdatedAt ?? null,createdAt:n.createdAt ?? null,
  }));
}

/** Metadata read model for author operations, independent of editable payloads. */
export interface AdminManagementNode extends Pick<NovelNode,
  'id'|'kind'|'parentId'|'order'|'revision'|'isPublic'|'publicSince'> {
  draft: Pick<Content,'title'>;
  live?: AdminGridNode['live'];
  published: AdminGridNode['published'];
}
/** Scoped author-editor read: the target alone is editable, context rows are metadata. */
export interface AdminEditorRead { mode: 'edit'|'create'; seriesId: string; kind: Kind; id: string; }
export interface AdminEditorNode extends AdminManagementNode {
  /** A context row can have the same shape as a word or category draft. */
  editable?: true;
  draft: Pick<Content,'title'|'details'> & Partial<Pick<Content,'body'|'pages'|'etymologySpellings'>>;
}
export interface AdminEditorTarget extends AdminEditorNode { editable:true; draft: Content; }
export function adminEditorAnchorKinds(read: AdminEditorRead): Kind[] {
  const result: Kind[] = [];
  for (let kind: Kind|null = read.mode==='edit' ? read.kind : parentKinds[read.kind]; kind!==null; kind=parentKinds[kind]) result.push(kind);
  return result;
}
export function adminEditorContextDetailKeys(read: AdminEditorRead): readonly string[] {
  if (read.mode==='create' && read.kind==='tip') return ['presets'];
  if (read.kind==='word') return read.mode==='edit' ? ['characters','wordClasses'] : ['wordClasses'];
  if (read.kind==='event'||read.kind==='periodization') return ['relativeYears','timelineBase'];
  return [];
}

/** PostgreSQL selects only the rows and fields in this projection. */
export function projectAdminEditorContext(library: Library, read: AdminEditorRead): AdminEditorNode[] {
  const anchorKind = adminEditorAnchorKinds(read)[0];
  if (!anchorKind || !matchesAdminEditorEntry(library.nodes,read.seriesId,anchorKind,read.id)) return [];
  const active = library.nodes.filter(n=>n.deletedAt==null);
  const indexed = new Map(active.map(n=>[n.id,n]));
  const scope = new Set<string>();
  const anchor = indexed.get(read.id)!;
  for (let n:NovelNode|undefined=anchor; n; n=n.parentId===null?undefined:indexed.get(n.parentId)) scope.add(n.id);
  if (read.mode==='edit' && anchor.published) {
    const path = new Set<string>();
    let n:NovelNode|undefined=anchor;
    while (n && !path.has(n.id)) {
      path.add(n.id);
      const outgoing=n.previous?.snapshot.parentId;
      const category=outgoing ? indexed.get(outgoing) : undefined;
      if(n.kind==='tip' && category?.kind==='category' && category.parentId===read.seriesId)scope.add(category.id);
      const parent: string|null = n.published?.parentId!==undefined?n.published.parentId:n.parentId;
      if (n.kind==='series') {
        if (n.id===read.seriesId && parent===null) for (const id of path) scope.add(id);
        break;
      }
      n=parent===null?undefined:indexed.get(parent);
    }
  }
  const candidateParent = read.kind==='tip'?'category':read.kind==='word'&&read.mode==='edit'?'language':null;
  if (candidateParent) {
    const parents = new Set(active.filter(n=>n.kind===candidateParent&&n.parentId===read.seriesId).map(n=>n.id));
    for (const id of parents) scope.add(id);
    for (const n of active) if (n.kind===read.kind && n.parentId!==null && parents.has(n.parentId)) scope.add(n.id);
  }
  const childKind = read.mode==='edit'?(read.kind==='tip'?'tipSection':read.kind==='language'?'grammar':null):null;
  if (childKind) for (const n of active) if(n.kind===childKind&&n.parentId===read.id) scope.add(n.id);
  const timelineContext=read.kind==='periodization'||read.kind==='event';
  if(timelineContext) for(const n of active) if(n.kind==='periodization'&&n.parentId===read.seriesId)scope.add(n.id);
  const detailId = read.mode==='create'?read.id:anchor.parentId;
  function originDetails(word:NovelNode):Record<string, string> {
    const definition = parseWordMeanings(word.draft.details.meanings ?? '[]').find(m=>m.definition.trim())?.definition;
    return definition ? {definition} : {};
  }
  return active.filter(n=>scope.has(n.id)).map(n=>({
    id:n.id,kind:n.kind,parentId:n.parentId,order:n.order,revision:n.revision,isPublic:n.isPublic,publicSince:n.publicSince,
    ...(n.previous ? {live:{parentId:n.previous.snapshot.parentId ?? null,since:n.previous.since,title:n.previous.snapshot.value.title}} : {}),
    ...(read.mode==='edit'&&n.id===read.id?{editable:true as const}:{}),
    draft:read.mode==='edit'&&n.id===read.id?n.draft:{title:n.draft.title,details:
      read.kind==='word' && n.kind==='word' ? originDetails(n) : Object.fromEntries(
      (n.id===detailId||(timelineContext&&n.kind==='periodization'&&n.parentId===read.seriesId)?adminEditorContextDetailKeys(read):[]).flatMap(key=>n.draft.details[key]===undefined?[]:[[key,n.draft.details[key]] as const]))},
    published:n.published?{value:{title:n.published.value.title},parentId:n.published.parentId,publishedAt:n.published.publishedAt}:null,
  }));
}

export type AdminOrderKind = Exclude<Kind,'tip'|'word'>;
export interface AdminOrderScope { kind: AdminOrderKind; parentId: string | null; }
export function isAdminOrderKind(kind: unknown): kind is AdminOrderKind {
  return isKind(kind) && kind !== 'tip' && kind !== 'word';
}
export function adminOrderParentKind(kind: AdminOrderKind): Kind | null {
  return parentKinds[kind];
}

/** Read-only legacy preview projection. PostgreSQL performs its own scoped query. */
export function projectAdminManagement(library: Library, seriesId: string | null,
  order?: AdminOrderScope): AdminManagementNode[] {
  const active = library.nodes.filter(n => n.deletedAt == null);
  const indexed = new Map(active.map(n => [n.id,n]));
  const scope = new Set<string>();
  if (order && order.kind !== 'series') {
    let current = order.parentId ? indexed.get(order.parentId) : undefined;
    if (!current || current.kind !== adminOrderParentKind(order.kind)) return [];
    while (current && !scope.has(current.id)) {
      scope.add(current.id);
      if (current.parentId === null) break;
      current = indexed.get(current.parentId);
    }
    if (!current || current.kind !== 'series' || current.id !== seriesId || current.parentId !== null) return [];
    for (const n of active) if (n.kind === order.kind && n.parentId === order.parentId) scope.add(n.id);
  } else {
    for (const n of active) if (n.kind === 'series' && n.parentId === null &&
      (seriesId === null || n.id === seriesId)) scope.add(n.id);
    if (seriesId !== null) {
      let changed = true;
      while (changed) {
        changed = false;
        for (const n of active) if (n.parentId && scope.has(n.parentId) && !scope.has(n.id)) {
          scope.add(n.id); changed = true;
        }
      }
    }
  }
  return active.filter(n => scope.has(n.id)).map(n => ({
    id:n.id,kind:n.kind,parentId:n.parentId,order:n.order,revision:n.revision,
    draft:{title:n.draft.title},published:n.published?{value:{title:n.published.value.title},
      parentId:n.published.parentId,publishedAt:n.published.publishedAt}:null,
    isPublic:n.isPublic,publicSince:n.publicSince,
    ...(n.previous ? {live:{parentId:n.previous.snapshot.parentId ?? null,since:n.previous.since,title:n.previous.snapshot.value.title}} : {}),
  }));
}

/** Read-only saved chapter draft, with no publication or editable metadata. */
export interface AdminChapterPreview {
  seriesId: string;
  seriesTitle: string;
  chapterId: string;
  draft: Pick<Content, 'title'|'body'|'pages'>;
}

/** The legacy read-only store has no indexed query; preserve the same boundary. */
export function projectAdminChapterPreview(library: Library, seriesId: string, chapterId: string): AdminChapterPreview | null {
  const active = library.nodes.filter(n => n.deletedAt == null);
  const chapter = active.find(n => n.id === chapterId && n.kind === 'chapter');
  const part = active.find(n => n.id === chapter?.parentId && n.kind === 'part');
  const volume = active.find(n => n.id === part?.parentId && n.kind === 'volume');
  const series = active.find(n => n.id === volume?.parentId && n.id === seriesId && n.kind === 'series' && n.parentId === null);
  if (!chapter || !part || !volume || !series) return null;
  return {seriesId,seriesTitle:series.draft.title,chapterId,draft:{title:chapter.draft.title,body:chapter.draft.body,
    ...(chapter.draft.pages === undefined ? {} : {pages:[...chapter.draft.pages]})}};
}

/** Reference lookup read models. Search results never contain the selected
 * document payload, and detail only carries fields used by the reference pane. */
export const materialReferenceKinds = ['tip','language','word','grammar','periodization','event'] as const;
export type MaterialReferenceKind = (typeof materialReferenceKinds)[number];
export type MaterialReferenceFilter = MaterialReferenceKind | 'materials';
export type AuthorReferenceKind = MaterialReferenceKind | 'memo';
export type AuthorReferenceFilter = MaterialReferenceFilter | 'memo';
export interface AuthorReferenceSummary {
  id: string; kind: AuthorReferenceKind; title: string; parentLabel: string;
  /** One-based positions for ambiguous names only, before search and pagination. */
  position?: number; parentPosition?: number;
}
export interface AuthorReferenceDetail extends AuthorReferenceSummary {
  body?: string;
  hasSnapshot: boolean;
  sections?: {title:string;body:string}[];
  meanings?: WordMeaning[];
  characters?: string;
  wordClasses?: string;
  years?: {offset:number|null;local:number|null;common:string|null;baseId:string;baseTitle:string};
}
export interface AuthorReferenceRow {
  id:string; kind:Kind; parentId:string|null; order:number; title:string;
  body:string; details:Details; hasSnapshot:boolean;
}
export type AuthorReferenceRead =
  | {mode:'search';kind:MaterialReferenceFilter;query:string}
  | {mode:'detail';kind:MaterialReferenceKind;id:string}
  | {mode:'labels';kind:'word';ids:string[]};
export function isMaterialReferenceKind(value:unknown): value is MaterialReferenceKind {
  return typeof value==='string' && (materialReferenceKinds as readonly string[]).includes(value);
}
export function referenceNeedle(query:string):string { return query.trim().toLocaleLowerCase(); }
export function referenceMatches(fields:string[],needle:string):boolean {
  return fields.some(value=>value.toLocaleLowerCase().includes(needle));
}
/** Shared read plan: no story rows, no snapshots, and only the search/detail
 * fields demanded by the chosen domain. SQL applies it before data transfer. */
export function authorReferenceProjection(read:AuthorReferenceRead): {scopeKinds:Kind[];bodyKinds:Kind[];detailKeys:Partial<Record<Kind,string[]>>} {
  const targets:Kind[]=read.kind==='materials'?[...materialReferenceKinds]:[read.kind];
  const scope=new Set<Kind>(['series',...targets]);
  if(targets.includes('tip')) {scope.add('category');scope.add('tipSection')}
  if(targets.includes('word')||targets.includes('grammar'))scope.add('language');
  if(targets.includes('event'))scope.add('periodization');
  const withText=read.mode==='detail'||(read.mode==='search'&&!!referenceNeedle(read.query));
  const bodyKinds=withText?[...targets.filter(hasIndependentBody),...(targets.includes('tip')?['tipSection' as const]:[])]:[];
  const detailKeys:Partial<Record<Kind,string[]>>={};
  if(withText){
    if(targets.includes('word')){detailKeys.word=['meanings'];detailKeys.language=['wordClasses']}
    if(targets.includes('periodization')||targets.includes('event'))detailKeys.periodization=['relativeYears','timelineBase'];
    if(targets.includes('event'))detailKeys.event=['year'];
    if(read.mode==='detail'&&read.kind==='language')detailKeys.language=['characters','wordClasses'];
  }
  return {scopeKinds:[...scope],bodyKinds,detailKeys};
}
export function projectAuthorReferenceRows(library:Library,seriesId:string,read:AuthorReferenceRead):AuthorReferenceRow[]{
  const plan=authorReferenceProjection(read);
  const candidates=library.nodes.filter(n=>n.deletedAt==null&&plan.scopeKinds.includes(n.kind));
  const scope=new Set(candidates.filter(n=>n.kind==='series'&&n.id===seriesId&&n.parentId===null).map(n=>n.id));
  let changed=true;
  while(changed){changed=false;for(const n of candidates)if(n.parentId&&scope.has(n.parentId)&&!scope.has(n.id)){scope.add(n.id);changed=true}}
  const target=read.mode==='detail'?candidates.find(n=>n.id===read.id&&n.kind===read.kind&&scope.has(n.id)):undefined;
  return candidates.filter(n=>scope.has(n.id)&&(read.mode==='search'||
    (read.mode==='labels'?read.ids.includes(n.id):!!target&&(n.id===target.id||n.id===target.parentId||
      (target.kind==='tip'&&n.kind==='tipSection'&&n.parentId===target.id)||
      ((target.kind==='periodization'||target.kind==='event')&&n.kind==='periodization'&&n.draft.details.timelineBase==='true'))))).map(n=>({
    id:n.id,kind:n.kind,parentId:n.parentId,order:n.order,title:n.draft.title,
    body:plan.bodyKinds.includes(n.kind)?n.draft.body??'':'',
    details:Object.fromEntries((plan.detailKeys[n.kind]??[]).flatMap(key=>n.draft.details[key]===undefined?[]:[[key,n.draft.details[key]]])),
    hasSnapshot:read.mode==='detail'&&n.id===target?.id&&!!n.published,
  }));
}
function referenceSummary(row:AuthorReferenceRow,byId:Map<string,AuthorReferenceRow>):AuthorReferenceSummary {
  const parent=row.parentId?byId.get(row.parentId):undefined;
  return {id:row.id,kind:row.kind as MaterialReferenceKind,title:row.title,parentLabel:parent&&parent.kind!=='series'?parent.title:''};
}
export function numberedTitle(title:string, position?:number):string {
  return position===undefined ? title : title+' (#'+position+')';
}

/** Compare visible sibling names before filtering. Never rewrite the source
 * title, or use normalized strings as IDs, search criteria or stored values. */
export function duplicateTitleIds<T extends {id:string;kind?:Kind;parentId?:string|null;order:number}>(
  rows:Iterable<T>, title:(row:T)=>string,
):Set<string> {
  const key=(row:T,label:string)=>JSON.stringify([row.parentId,row.kind,label.normalize('NFC').replace(/\s+/gu,' ').trim()]);
  const first=new Map<string,T>(),numbered=new Set<T>();
  for(const row of rows){
    const name=key(row,title(row));
    const previous=first.get(name);
    if(previous!==undefined){
      numbered.add(previous);
      numbered.add(row);
    }else first.set(name,row);
  }
  // The suffix itself can be part of a literal title. Set iteration visits
  // newly added rows too, so even a chain of collisions is handled once per row.
  for(const row of numbered){
    const literal=first.get(key(row,numberedTitle(title(row),row.order+1)));
    if(literal)numbered.add(literal);
  }
  return new Set(Array.from(numbered,row=>row.id));
}
function referenceYears(row:AuthorReferenceRow,byId:Map<string,AuthorReferenceRow>):NonNullable<AuthorReferenceDetail['years']>{
  const period=row.kind==='periodization'?row:byId.get(row.parentId??'');
  const bases=[...byId.values()].filter(n=>n.kind==='periodization'&&n.parentId===period?.parentId&&n.details.timelineBase==='true');
  if(bases.length!==1||bases[0]!.details.relativeYears!=='0'||!period||parseRelativeYear(period.details.relativeYears)===null)throw new Error('Invalid author chronology');
  const base=bases[0]!;
  const identity={baseId:base.id,baseTitle:base.title};
  if(row.kind==='periodization')return {...identity,offset:parseRelativeYear(row.details.relativeYears),local:null,common:null};
  return {...identity,offset:null,local:parseRelativeYear(row.details.year),common:timelineYearIn(period.details.relativeYears,row.details.year)};
}
function referenceMeanings(row:AuthorReferenceRow,byId:Map<string,AuthorReferenceRow>):WordMeaning[]{
  try{
    const classes=new Map(parseLanguageWordClasses(byId.get(row.parentId??'')?.details.wordClasses??'[]').map(c=>[c.id,c.name]));
    return parseWordMeanings(row.details.meanings??'[]').map(m=>({...m,partOfSpeech:classes.get(m.partOfSpeechId)??'',
      etymologies:m.etymologies.map(o=>({...o,wordTitle:o.wordId?byId.get(o.wordId)?.title:undefined,
        languageTitle:o.languageId?byId.get(o.languageId)?.title:undefined}))}));
  }catch{return []}
}
export function authorReferenceLabelIds(rows:AuthorReferenceRow[],id:string):string[]{
  const row=rows.find(x=>x.id===id&&x.kind==='word');
  try{return [...new Set(parseWordMeanings(row?.details.meanings??'[]').flatMap(m=>m.etymologies.flatMap(o=>[o.wordId,o.languageId].filter((v):v is string=>!!v))))]}catch{return []}
}
export function authorReferenceSummaries(rows:AuthorReferenceRow[],kind:MaterialReferenceFilter,query:string,excludeId?:string):AuthorReferenceSummary[]{
  const byId=new Map(rows.map(n=>[n.id,n])),needle=referenceNeedle(query);
  const duplicates=duplicateTitleIds(rows,n=>n.title);
  const sectionMatches=new Set<string>();
  if(needle) for(const row of rows){
    if(row.kind==='tipSection' && row.parentId && referenceMatches([row.title,row.body],needle))sectionMatches.add(row.parentId);
  }
  return rows.filter(n=>{
    if(n.id===excludeId||!isMaterialReferenceKind(n.kind)||(kind!=='materials'&&n.kind!==kind))return false;
    if(!needle)return true;
    const fields=[n.title,n.body,referenceSummary(n,byId).parentLabel];
    if(n.kind==='word')for(const m of referenceMeanings(n,byId))fields.push(m.definition,m.partOfSpeech??'',...m.etymologies.map(e=>e.note));
    if(n.kind==='periodization'||n.kind==='event'){
      const years=referenceYears(n,byId);
      for(const y of [years.offset,years.local,years.common])if(y!==null)fields.push(String(y));
    }
    if(n.kind==='tip' && sectionMatches.has(n.id))return true;
    return referenceMatches(fields,needle);
  }).map(n=>{
    const summary=referenceSummary(n,byId);
    const parent=n.parentId?byId.get(n.parentId):undefined;
    if(duplicates.has(n.id))summary.position=n.order+1;
    if(parent&&duplicates.has(parent.id))summary.parentPosition=parent.order+1;
    return summary;
  }).sort(compareAuthorReferences);
}
// Equal titles need a stable tie-breaker across requests, including private memos.
export function compareAuthorReferences(a:AuthorReferenceSummary,b:AuthorReferenceSummary):number {
  return a.title.localeCompare(b.title,'ja') || a.id.localeCompare(b.id,'en');
}
export function authorReferenceDetail(rows:AuthorReferenceRow[],kind:MaterialReferenceKind,id:string,labels:AuthorReferenceRow[]=[]):AuthorReferenceDetail|null {
  const row=rows.find(n=>n.id===id&&n.kind===kind);if(!row)return null;
  const byId=new Map([...labels,...rows].map(n=>[n.id,n]));
  const base={...referenceSummary(row,byId),...(hasIndependentBody(kind)?{body:row.body}:{}),hasSnapshot:row.hasSnapshot};
  if(kind==='tip')return {...base,sections:rows.filter(n=>n.kind==='tipSection'&&n.parentId===id)
    .sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title,'ja')).map(n=>({title:n.title,body:n.body}))};
  if(kind==='word')return {...base,meanings:referenceMeanings(row,byId)};
  if(kind==='language')return {...base,characters:row.details.characters,wordClasses:row.details.wordClasses};
  if(kind==='event'||kind==='periodization')return {...base,years:referenceYears(row,byId)};
  return base;
}

export function domainError(code: DomainError['code'], message: string, existingWordId?: string): never {
  throw { code, message, ...(existingWordId ? { existingWordId } : {}) } as DomainError;
}
export function isKind(value: unknown): value is Kind {
  return typeof value === 'string' && (kinds as readonly string[]).includes(value);
}
function inputText(value: unknown): string {
  if (typeof value !== 'string') domainError('bad-request', '文字列を指定してください。');
  return value;
}
function normalizeContent(raw: unknown, kind: Kind, previous?: Details): Content {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) domainError('bad-request', '入力データが不正です。');
  const value = raw as Record<string, unknown>;
  const title = inputText(value.title).trim();
  if (!title) domainError('bad-request', 'タイトルを入力してください。');
  const details: Details = {};
  if (value.details !== undefined) {
    if (!value.details || typeof value.details !== 'object' || Array.isArray(value.details)) domainError('bad-request', '詳細データが不正です。');
    const entries = Object.entries(value.details);
    for (const [key, val] of entries) {
      if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(key)) domainError('bad-request', '詳細項目キーが不正です。');
      details[key] = inputText(val);
    }
  }
  checkDraftDetails(kind, details, previous);
  // TL-03: preserve unset year values, but reject non-integer values when
  // provided. RelativeYears and Event.Year remain separate until the approved
  // cross-period conversion contract is decided.
  const yearKey = kind === 'event' ? 'year' : kind === 'periodization' ? 'relativeYears' : null;
  if (yearKey && details[yearKey] !== undefined && details[yearKey]!.trim() !== '' &&
      parseRelativeYear(details[yearKey]) === null) {
    domainError('bad-request', '年数は0と負数を含む整数で入力してください。');
  }
  if (kind === 'category' && details.presets !== undefined && details.presets !== previous?.presets) {
    details.presets = JSON.stringify(parsePresets(details.presets));
  }
  if (kind !== 'chapter' && value.pages !== undefined) domainError('bad-request', 'ページ配列は章にのみ指定できます。');
  if (!hasIndependentBody(kind)) return { title, details };
  const body = inputText(value.body ?? '');
  if (kind === 'chapter') {
    const pages = value.pages === undefined ? validateChapterPages(body.split(PAGE_MARKER))
      : validateChapterPages(value.pages);
    return { title, body: joinChapterPages(pages), details, pages };
  }
  return { title, body, details };
}
/** Referential integrity for a source language and word within one Series. */
function validateMeaningReferences(library: Library, languageId: string, content: Content): void {
  if (content.details.meanings === undefined) return;
  const meanings = parseWordMeanings(content.details.meanings);
  const sourceSeries = ancestorsOf(library, languageId)[0]?.id;
  for (const meaning of meanings) for (const origin of meaning.etymologies) {
    if (!origin.languageId) continue;
    const language = find(library, origin.languageId);
    if (language.kind !== 'language' || ancestorsOf(library, language.id)[0]?.id !== sourceSeries) {
      domainError('bad-request', '語源の参照言語は同一シリーズに所属する必要があります。');
    }
    if (origin.wordId) {
      const word = find(library, origin.wordId);
      if (word.kind !== 'word' || word.parentId !== language.id) {
        domainError('bad-request', '語源の参照単語は指定した言語に所属する必要があります。');
      }
    }
  }
}
/** Keep saved reference labels separate from the byte-preserved author payload.
 * Only explicit source publication releases captured labels to readers.
 * Legacy drafts can recover a label only from a currently readable snapshot.
 */
function captureEtymologySpellings(library: Library, content: Content, publishingAt?: number): void {
  const raw = content.details.meanings;
  const spellings: Record<string, string> = {};
  if (raw !== undefined) for (const meaning of parseWordMeanings(raw)) for (const origin of meaning.etymologies) {
    if (!origin.wordId) continue;
    const key = `${meaning.id}/${origin.id}`;
    const target = publishingAt === undefined
      ? library.nodes.find(node => node.id === origin.wordId && node.kind === 'word' && node.deletedAt == null)
      : readableReference(library, origin.wordId, 'word', publishingAt);
    const spelling = publishingAt === undefined
      ? (target?.parentId === origin.languageId ? target?.draft.title : undefined)
      : content.etymologySpellings?.[key] ?? (target?.parentId === origin.languageId ? target?.published?.value.title : undefined);
    if (spelling) spellings[key] = spelling;
  }
  if (Object.keys(spellings).length) content.etymologySpellings = spellings;
  else delete content.etymologySpellings;
}
/** Require stable POS IDs against the owning language's draft master at persistence boundaries. */
function validateWordClassIds(library: Library, languageId: string, content: Content, phase: 'draft' | 'publication' = 'draft'): void {
  if (content.details.meanings === undefined) return;
  const language = find(library, languageId);
  const classes = parseLanguageWordClasses(language.draft.details.wordClasses ?? '[]');
  const ids = new Set(classes.map(entry => entry.id));
  // The master snapshot supplies public labels. Draft renames keep the same ID.
  const publishedIds = phase === 'publication'
    ? new Set(parseLanguageWordClasses(language.published?.value.details.wordClasses ?? '[]').map(entry => entry.id))
    : null;
  for (const meaning of parseWordMeanings(content.details.meanings)) {
    if (!isRegisteredCreateWordPartOfSpeech(Boolean(meaning.partOfSpeechId), ids.has(meaning.partOfSpeechId))) {
      rejectAuthorInput('word-class-invalid', '品詞は所属言語の品詞マスタから選択してください。');
    }
    if (publishedIds && !publishedIds.has(meaning.partOfSpeechId)) {
      rejectAuthorInput('word-class-unpublished', 'この単語の品詞はまだ公開されていません。先に言語の変更を公開してください。');
    }
  }
}
/** Related settings must resolve to another Tip inside the same Series. */
function validateTipReferences(library: Library, sourceId: string, categoryId: string, content: Content): void {
  if (content.details.tagIds !== undefined) {
    // Persist the canonical UUID representation used for catalog membership.
    content.details.tagIds = JSON.stringify(parseTipTagIds(content.details.tagIds));
  }
  // Published display tags are projection-owned; author submissions use tagIds.
  if (content.details.tags !== undefined) domainError('bad-request', 'タグはマスタIDで指定してください。');
  if (content.details.relatedTipIds === undefined) return;
  const seriesId = ancestorsOf(library, categoryId)[0]?.id;
  for (const targetId of parseTipRelationIds(content.details.relatedTipIds)) {
    if (targetId === sourceId) domainError('bad-request', '自身を関連設定に指定できません。');
    const target = find(library, targetId);
    if (target.kind !== 'tip' || !target.parentId ||
      ancestorsOf(library, target.parentId)[0]?.id !== seriesId) {
      domainError('bad-request', '関連設定は同一シリーズの設定に限定されます。');
    }
  }
}
function validateLanguageStructure(content: Content): void {
  if (content.details.characters !== undefined) parseLanguageCharacters(content.details.characters);
  if (content.details.wordClasses !== undefined) parseLanguageWordClasses(content.details.wordClasses);
}
function find<T extends Pick<NovelNode,'id'|'deletedAt'>>(library: {nodes:T[]}, id: string, indexed?: ReadonlyMap<string, T>): T {
  const item = indexed ? indexed.get(id) : library.nodes.find(n => n.id === id);
  if (!item || item.deletedAt != null) domainError('not-found', '項目が見つかりません。');
  return item;
}
/** A language owns a spelling; different languages may independently use the same spelling. */
function rejectSameLanguageSpelling(library: Library, languageId: string, title: string, now: number, editingWordId?: string): void {
  const spelling = title.trim();
  const existing = library.nodes.find(node => node.kind === 'word' && node.parentId === languageId &&
    node.id !== editingWordId && node.deletedAt == null &&
    hasSameLanguageSpellingCollision(node.draft.title.trim() === spelling,
      node.published?.value.title.trim() === spelling || currentEdition(node,now).published?.value.title.trim() === spelling));
  if (existing) domainError('duplicate-spelling',
    '同じ言語内に同じスペルの単語が登録されています。新規登録はできません。', existing.id);
}
function currentEdition<T extends PublicReadNode>(node:T, now:number): T {
  if (!node.previous || node.publicSince === null || node.publicSince <= now) return node;
  return {...node, published:node.previous.snapshot, publicSince:node.previous.since, previous:undefined};
}
function atTime<T extends PublicReadNode>(library:PublicReadLibrary<T>, now:number):PublicReadLibrary<T> {
  if (!library.nodes.some(n => n.previous)) return library;
  return {nodes:library.nodes.map(n=>currentEdition(n,now))};
}
function clone<T>(value: T): T { return structuredClone(value); }
function assertLibrary(library: Library): void {
  if (!library || !Array.isArray(library.nodes)) domainError('bad-request', 'データベース形式が不正です。');
}
export function newLibrary(): Library { return { nodes: [] }; }
/** Reserve active draft and retained snapshot positions independently. */
function nextSiblingOrder(library: Library, kind: Kind, parentId: string | null, now: number, excludedId?: string): number {
  let max = -1;
  for (const node of library.nodes) {
    if (node.deletedAt != null || node.kind !== kind || node.id === excludedId) continue;
    if (node.parentId === parentId) max = Math.max(max, node.order);
    for (const edition of [node.published,currentEdition(node,now).published]) {
      if (edition && (edition.parentId !== undefined ? edition.parentId : node.parentId) === parentId)
        max = Math.max(max, edition.order ?? node.order);
    }
  }
  if (max >= 2147483647) domainError('bad-request', '順序の上限に達しました。先に並べ替えを行ってください。');
  return max + 1;
}

export function createNode(library: Library, input: { id: string; kind: Kind; parentId?: string | null; content: Content; isPublic?: boolean; now: number }): Library {
  assertLibrary(library);
  if (!isKind(input.kind)) domainError('bad-request', '種類が不正です。');
  if (input.isPublic !== undefined && (input.kind !== 'word' || typeof input.isPublic !== 'boolean')) {
    domainError('bad-request', '単語の初期公開設定が不正です。');
  }
  if (!/^[0-9a-f-]{36}$/.test(input.id) || library.nodes.some(n => n.id === input.id)) domainError('bad-request', 'IDが不正です。');
  const parentKind = parentKinds[input.kind];
  const parent = input.parentId ? find(library, input.parentId) : null;
  if (parentKind === null ? parent !== null : parent?.kind !== parentKind) domainError('bad-request', '親子階層が不正です。');
  const content = normalizeContent(input.content, input.kind);
  if (input.kind === 'periodization' && parent) {
    const hasPeriod = library.nodes.some(node => node.kind === 'periodization' &&
      node.parentId === parent.id && node.deletedAt == null);
    if (content.details.timelineBase !== undefined &&
      content.details.timelineBase !== (hasPeriod ? undefined : 'true')) {
      domainError('bad-request', '基準年代区分の識別は変更できません。');
    }
    if (!hasPeriod) {
      const offset = content.details.relativeYears;
      if (offset !== undefined && offset.trim() !== '' && parseRelativeYear(offset) !== 0) {
        domainError('bad-request', '基準年代区分の相対年数は0である必要があります。');
      }
      content.details.timelineBase = 'true';
      content.details.relativeYears = '0';
    } else {
      const offset = parseRelativeYear(content.details.relativeYears);
      if (offset === null) domainError('bad-request', '基準以外の年代区分には相対年数が必要です。');
      content.details.relativeYears = String(offset);
    }
  }
  if (input.kind === 'word' && parent) rejectSameLanguageSpelling(library, parent.id, content.title, input.now);
  if (input.kind === 'word' && parent) validateWordClassIds(library, parent.id, content);
  if (input.kind === 'word' && parent) {
    validateMeaningReferences(library, parent.id, content);
    captureEtymologySpellings(library, content);
  }
  if (input.kind === 'tip' && parent) validateTipReferences(library, input.id, parent.id, content);
  if (input.kind === 'language') validateLanguageStructure(content);
  // Preset sections use a deterministic ID derived from the Tip's first 30
  // characters. Two distinct Tip IDs can share that prefix: reject the second
  // creation before mutating the library rather than creating ambiguous IDs.
  const copiedPresets = input.kind === 'tip' && parent
    ? parsePresets(parent.draft.details.presets ?? '[]') : [];
  const generatedIds = copiedPresets.map((_, i) =>
    `${input.id.slice(0, 30)}${i.toString().padStart(6, '0')}`);
  if (generatedIds.length > 0) {
    const existingIds = new Set(library.nodes.map(node => node.id));
    if (generatedIds.some(id => id === input.id || existingIds.has(id))) {
      domainError('bad-request', '設定項目のIDが既存データと重複しています。');
    }
  }
  const next = clone(library);
  const parentId = parent?.id ?? null;
  // Deletion and draft moves can leave gaps. A moved Tip also reserves its
  // published position in its old category until explicit publication.
  const order = nextSiblingOrder(next, input.kind, parentId, input.now);
  next.nodes.push({ id: input.id, kind: input.kind, parentId,
    order, draft: content, revision: 1, published: null,
    deletedAt: null,
    isPublic: input.kind === 'word' ? (input.isPublic ?? true) : false,
    publicSince: null, updatedAt: input.now, draftUpdatedAt: input.now, createdAt: input.now });
  // New Tip copies category presets once, with no future propagation.
  if (input.kind === 'tip' && parent) {
    for (const [i, preset] of copiedPresets.entries()) {
      next.nodes.push({ id: generatedIds[i]!, kind: 'tipSection',
        parentId: input.id, order: i, draft: { title: preset.title, body: preset.body, details: {} },
        revision: 1, published: null, isPublic: false, publicSince: null, updatedAt: input.now, draftUpdatedAt: input.now, createdAt: input.now });
    }
  }
  return next;
}
export function parsePresets(raw: string): { title: string; body: string }[] {
  let obj: unknown;
  try { obj = JSON.parse(raw); } catch { domainError('bad-request', 'プリセットJSONが不正です。'); }
  if (!Array.isArray(obj)) domainError('bad-request', 'プリセット形式が不正です。');
  return obj.map((p: unknown) => {
    if (!p || typeof p !== 'object') domainError('bad-request', 'プリセット要素が不正です。');
    const v = p as Record<string,unknown>;
    const title = inputText(v.title).trim();
    if (!title) rejectAuthorInput('preset-title-required', 'プリセットの項目名を入力してください。');
    return { title, body: inputText(v.body ?? '') };
  });
}
export function editNode(library: Library, id: string, expectedRevision: number, content: Content, now: number): Library {
  const next = clone(library);
  const item = find(next, id);
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== item.revision) domainError('conflict', '他の編集により更新されています。');
  const previousTimelineBase = item.draft.details.timelineBase;
  const wasTimelineBase = previousTimelineBase === 'true';
  item.draft = normalizeContent(content, item.kind, item.draft.details);
  if (item.kind === 'periodization') {
    if (item.draft.details.timelineBase !== undefined && item.draft.details.timelineBase !== previousTimelineBase) {
      domainError('bad-request', '基準年代区分の識別は変更できません。');
    }
    if (previousTimelineBase !== undefined) item.draft.details.timelineBase = previousTimelineBase;
    const offset = parseRelativeYear(item.draft.details.relativeYears);
    if (wasTimelineBase) {
      if (offset !== null && offset !== 0) domainError('bad-request', '基準年代区分の相対年数は変更できません。');
      item.draft.details.relativeYears = '0';
    } else {
      if (offset === null) domainError('bad-request', '基準以外の年代区分には相対年数が必要です。');
      item.draft.details.relativeYears = String(offset);
    }
  }
  if (item.kind === 'word' && item.parentId) rejectSameLanguageSpelling(next, item.parentId, item.draft.title, now, id);
  if (item.kind === 'language') {
    validateLanguageStructure(item.draft);
    // A class may be renamed or reordered freely, but its stable ID cannot
    // disappear while an existing draft or published word still refers to it.
    const allowed = new Set(parseLanguageWordClasses(item.draft.details.wordClasses ?? '[]').map(entry => entry.id));
    for (const word of next.nodes) {
      if (word.kind !== 'word' || word.parentId !== item.id || word.deletedAt != null) continue;
      for (const raw of [word.draft.details.meanings, word.published?.value.details.meanings, currentEdition(word,now).published?.value.details.meanings]) {
        if (!raw) continue;
        if (parseWordMeanings(raw).some(meaning => meaning.partOfSpeechId && !allowed.has(meaning.partOfSpeechId))) {
          rejectAuthorInput('word-class-in-use', '単語から参照中の品詞マスタ項目は削除できません。');
        }
      }
    }
  }
  if (item.kind === 'word' && item.parentId) {
    validateWordClassIds(next, item.parentId, item.draft);
    validateMeaningReferences(next, item.parentId, item.draft);
    captureEtymologySpellings(next, item.draft);
  }
  if (item.kind === 'tip' && item.parentId) {
    validateTipReferences(next, id, item.parentId, item.draft);
  }
  item.revision += 1;
  item.updatedAt = now;
  item.draftUpdatedAt = now;
  return next;
}
/** Move only a Tip's draft membership. Existing public projections keep the
 * snapshot parent until the author explicitly republishes the Tip. */
/** AC-76: mark a previously published, now private leaf as deleted.
 * Keep its draft and snapshot in the DB for audit; reader/admin projections and
 * future mutations must no longer resolve this ID. Never cascade. */
/** Unpublished, unscheduled drafts and explicitly private content may be deleted. */
export function canSoftDeleteOwnState(item: Pick<NovelNode, 'isPublic' | 'publicSince'> & {published: object|null}): boolean {
  return !item.isPublic || (item.published === null && item.publicSince === null);
}
export function softDeleteNode(library: Library, id: string, expectedRevision: number, now: number): Library {
  assertLibrary(library);
  if (!Number.isSafeInteger(now) || now < 0) domainError('bad-request', '削除日時が不正です。');
  const item = find(library, id);
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== item.revision) {
    domainError('conflict', '別の編集によって改訂されています。');
  }
  if (!canSoftDeleteOwnState(item)) {
    domainError('bad-request', '未公開・予約なし、または自身が非公開の対象のみ削除できます。');
  }
  if (item.kind === 'periodization' && item.draft.details.timelineBase === 'true' &&
    library.nodes.some(other => other.kind === 'periodization' && other.id !== id &&
      other.parentId === item.parentId && other.deletedAt == null)) {
    domainError('bad-request', '他の年代区分が残っている間は基準年代区分を削除できません。');
  }
  // Both draft and published ancestry must be free of dependents.
  for (const other of library.nodes) {
    if (other.id === id || other.deletedAt != null) continue;
    if (other.parentId === id || other.published?.parentId === id || currentEdition(other,now).published?.parentId === id) {
      domainError('bad-request', '子要素が残っている対象は削除できません。');
    }
    for (const content of [other.draft, other.published?.value, currentEdition(other,now).published?.value]) {
      if (!content) continue;
      if (other.kind === 'tip' && content.details.relatedTipIds !== undefined &&
          parseTipRelationIds(content.details.relatedTipIds).includes(id)) {
        domainError('bad-request', '関連設定として参照されている対象は削除できません。');
      }
      if (other.kind === 'word' && content.details.meanings !== undefined) {
        for (const meaning of parseWordMeanings(content.details.meanings)) {
          if (meaning.etymologies.some(origin => origin.languageId === id || origin.wordId === id)) {
            domainError('bad-request', '語源として参照されている対象は削除できません。');
          }
        }
      }
    }
  }
  const next = clone(library);
  const target = find(next, id);
  target.deletedAt = now;
  target.revision += 1;
  target.updatedAt = now;
  return next;
}
export function moveTip(library: Library, id: string, expectedRevision: number, categoryId: string, now: number): Library {
  assertLibrary(library);
  if (typeof categoryId !== 'string' || !Number.isSafeInteger(now) || now < 0) {
    domainError('bad-request', '移動先または更新日時が不正です。');
  }
  const tip = find(library, id);
  if (tip.kind !== 'tip' || !tip.parentId || categoryId === tip.parentId) {
    domainError('bad-request', '設定の移動元・移動先が不正です。');
  }
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== tip.revision) {
    domainError('conflict', '別の編集によって改訂されています。');
  }
  const category = find(library, categoryId);
  if (category.kind !== 'category' ||
      ancestorsOf(library, tip.parentId)[0]?.id !== ancestorsOf(library, category.id)[0]?.id) {
    domainError('bad-request', '移動先は同じシリーズのカテゴリに限定されます。');
  }
  const next = clone(library);
  const draft = find(next, id);
  // Backfill legacy snapshot ancestry before changing the draft parent.
  if (draft.published) {
    if (draft.published.parentId === undefined) draft.published.parentId = draft.parentId;
    draft.published.order ??= draft.order;
  }
  // Append the draft in its new category without changing the old public list.
  draft.order = nextSiblingOrder(next, 'tip', categoryId, now, id);
  draft.parentId = categoryId;
  draft.revision += 1;
  draft.updatedAt = now;
  // No new presets and no changes to child TipSections, tags or published value.
  return next;
}
/** Capture the current saved draft, including its published ancestry and references. */
function capturePublishedSnapshot(next: Library, item: NovelNode, now: number): void {
  const id = item.id;
  if (item.kind === 'language') validateLanguageStructure(item.draft);
  // Legacy incomplete meanings remain readable, but may not become a new snapshot.
  if (item.kind === 'word' && item.parentId) validateWordClassIds(atTime(next,now), item.parentId, item.draft, 'publication');
  // An explicitly published category switch appends the Tip in the destination;
  // the earlier draft move must not change the old public list ordering.
  if (item.kind === 'tip' && item.published && item.published.parentId !== undefined &&
      item.published.parentId !== item.parentId) {
    item.order = nextSiblingOrder(next, 'tip', item.parentId, now, id);
  }
  const value = clone(item.draft);
  if (item.kind === 'word') captureEtymologySpellings(next, value, now);
  item.published = { value, sourceRevision: item.revision, publishedAt: now, parentId: item.parentId, order: item.order };
}
/** Validate the period publication schedule in the prospective transaction state.
 * The stable draft identity selects the base; its published snapshot and
 * own publication settings must admit every enabled secondary period. */
function validateTimelinePublication(library: Library, seriesId: string | null): void {
  const periods = library.nodes.filter(node => node.kind === 'periodization' &&
    node.parentId === seriesId && node.deletedAt == null);
  const bases = periods.filter(node => node.draft.details.timelineBase === 'true');
  if (bases.length !== 1 || bases[0]!.draft.details.relativeYears !== '0') {
    domainError('bad-request', '基準年代区分の整合性が不正です。');
  }
  const base = bases[0]!;
  for (const period of periods) {
    if (!period.isPublic) continue;
    if (!period.published || period.publicSince === null ||
        parseRelativeYear(period.published.value.details.relativeYears) === null ||
        (period.published.value.details.timelineBase === 'true') !== (period.id === base.id)) {
      domainError('bad-request', '年代区分の公開内容が正しくありません。');
    }
    if (period.id === base.id) {
      if (period.published.value.details.relativeYears !== '0') domainError('bad-request', '基準年代区分の公開年数が不正です。');
    } else if (!base.isPublic || !base.published || base.published.value.details.timelineBase !== 'true' ||
        base.published.value.details.relativeYears !== '0' || base.publicSince === null ||
        (base.previous?.since ?? base.publicSince) > (period.previous?.since ?? period.publicSince)) {
      domainError('bad-request', '基準年代区分は他の年代区分と同時か先に公開する必要があります。');
    }
  }
}
function validatePublicSince(value: number | null): void {
  if (value !== null && (!Number.isSafeInteger(value) || value < 0 || !Number.isFinite(new Date(value).getTime()))) {
    domainError('bad-request', '公開日時が不正です。');
  }
}
/** Omission keeps the existing start. Explicit null clears it to server time.
 * Capture and start are one mutation, including for a first publication. */
export function publishNode(library: Library, id: string, expectedRevision: number, now: number,
  publicSince?: number | null): Library {
  const next = clone(library);
  const item = find(next, id);
  if (expectedRevision !== item.revision) domainError('conflict', '変更が競合しています。');
  const start = publicSince === undefined ? item.publicSince : publicSince;
  validatePublicSince(start);
  const active = currentEdition(item, now);
  if (start !== null && start > now && active.isPublic && active.published &&
      active.publicSince !== null && active.publicSince <= now) {
    item.previous = {snapshot:active.published, since:active.publicSince};
  } else delete item.previous;
  capturePublishedSnapshot(next, item, now);
  // Publishing a word snapshot must not override an explicitly private word.
  // Other kinds retain their established publish-to-visible behavior.
  if (item.kind !== 'word') item.isPublic = true;
  item.publicSince = start ?? now;
  if (item.kind === 'periodization') validateTimelinePublication(next, item.parentId);
  // The snapshot references the revision we just captured, before the write.
  item.revision += 1;
  item.updatedAt = now;
  return next;
}
export function setVisibility(library: Library, id: string, expectedRevision: number, isPublic: boolean, publicSince: number | null, now: number): Library {
  const next = clone(library);
  const item = find(next, id);
  if (expectedRevision !== item.revision) domainError('conflict', '変更が競合しています。');
  if (typeof isPublic !== 'boolean') domainError('bad-request', '公開設定が不正です。');
  validatePublicSince(publicSince);
  if (isPublic && item.published === null) domainError('bad-request', '未公開です。先に原稿を公開してください。');
  // PB-18: re-publication is explicit publication of the current saved draft.
  // Changing only the date of an already-public item must not refresh its snapshot.
  if (isPublic && !item.isPublic) capturePublishedSnapshot(next, item, now);
  if (!isPublic || publicSince === null || publicSince <= now || item.publicSince === null ||
      item.publicSince <= now) delete item.previous;
  item.isPublic = isPublic;
  item.publicSince = isPublic ? (publicSince ?? now) : publicSince;
  if (item.kind === 'periodization') validateTimelinePublication(next, item.parentId);
  item.revision += 1;
  item.updatedAt = now;
  return next;
}
function ancestry<T extends PublicReadNode>(library: PublicReadLibrary<T>, id: string, usePublishedParent: boolean,
  indexed?: ReadonlyMap<string, T>): T[] {
  const chain: T[] = [];
  const visited = new Set<string>();
  let current: T | null = find(library, id, indexed);
  while (current) {
    if (visited.has(current.id) || chain.length > 32) domainError('bad-request', '階層に循環があります。');
    visited.add(current.id);
    chain.unshift(current);
    const parent: string | null = usePublishedParent && current.published?.parentId !== undefined
      ? current.published.parentId : current.parentId;
    current = parent ? find(library, parent, indexed) : null;
  }
  return chain;
}
export function ancestorsOf(library: Library, id: string): NovelNode[] { return ancestry(library, id, false); }
export function publicAncestorsOf<T extends PublicReadNode>(library: PublicReadLibrary<T>, id: string): T[] { return ancestry(library, id, true); }
/** Resolve an etymology reference without recursively projecting other word etymologies. */
function readableReference<T extends PublicReadNode>(library: PublicReadLibrary<T>, id: string, kind: Kind, now: number,
  indexed?: ReadonlyMap<string, T>): T | null {
  let chain: T[];
  try { chain = ancestry(library, id, true, indexed); } catch { return null; }
  const node = chain[chain.length - 1];
  if (!node || node.kind !== kind || !node.published) return null;
  return canReadPublished(
    chain.map(part => ({ isPublic: part.isPublic, publicSinceEpochMs: part.publicSince })),
    chain.every(part => part.published !== null), now,
  ) ? node : null;
}
function publicMeaning(library: PublicReadLibrary, meaning: WordMeaning, now: number, publishedClasses: readonly import('./language-structure.js').LanguageWordClass[],
  storedSpellings: Readonly<Record<string, string>> | undefined, indexed?: ReadonlyMap<string, PublicReadNode>): WordMeaning {
  const publicName = publishedWordClassName(meaning.partOfSpeechId, publishedClasses);
  return {
    id: meaning.id,
    // A draft-only class ID is private too: neither its ID nor its name crosses the public boundary.
    partOfSpeechId: publicName ? meaning.partOfSpeechId : '',
    ...(publicName ? { partOfSpeech: publicName } : {}),
    definition: meaning.definition,
    etymologies: meaning.etymologies.map(origin => {
      const language = origin.languageId
        ? readableReference(library, origin.languageId, 'language', now, indexed) : null;
      const word = origin.wordId && language
        ? readableReference(library, origin.wordId, 'word', now, indexed) : null;
      const currentSpelling = word && word.parentId === origin.languageId ? word.published!.value.title : undefined;
      const spelling = currentSpelling ?? storedSpellings?.[`${meaning.id}/${origin.id}`];
      return {
        id: origin.id, note: origin.note,
        ...(language ? {
          languageId: language.id,
          languageTitle: language.published!.value.title,
        } : {}),
        // The link is part of the source's own published data, not authority to read its target.
        ...(origin.wordId ? { wordId: origin.wordId, ...(spelling ? { wordTitle: spelling } : {}) } : {}),
      };
    }),
  };
}
// Scoped to one read at one publication instant. Never retain snapshots across requests.
type PublicTimeline = { baseId: string; baseTitle: string; offsets: Map<string, string> };
type PublicTimelines = Map<string, PublicTimeline>;

/** Resolve the named base exclusively from effectively public snapshots in
 * the admitted series. Invalid persisted public data is an internal error,
 * not a normal empty chronology or a guessed base. */
function resolvePublicTimeline(library: PublicReadLibrary, seriesId: string, now: number,
  indexed?: ReadonlyMap<string, PublicReadNode>): PublicTimeline {
  const periods = library.nodes.filter(n => n.kind === 'periodization' &&
    (n.published?.parentId !== undefined ? n.published.parentId : n.parentId) === seriesId &&
    readableReference(library, n.id, 'periodization', now, indexed));
  const bases = periods.filter(n => n.published?.value.details?.timelineBase === 'true');
  if (bases.length !== 1 || bases[0]!.published?.value.details?.relativeYears !== '0' ||
    periods.some(n => parseRelativeYear(n.published?.value.details?.relativeYears) === null)) throw new Error('Invalid public chronology');
  const base = bases[0]!;
  const offsets = new Map<string, string>();
  for (const period of periods) offsets.set(period.id, period.published!.value.details!.relativeYears!);
  return { baseId: base.id, baseTitle: base.published!.value.title, offsets };
}
function publicTimelineDetails(library: PublicReadLibrary, path: PublicReadNode[], now: number,
  indexed?: ReadonlyMap<string, PublicReadNode>, timelines?: PublicTimelines): Details {
  const node = path.at(-1);
  if (!node || (node.kind !== 'periodization' && node.kind !== 'event')) return {};
  const series = path[0];
  const period = node.kind === 'periodization' ? node : path.at(-2);
  if (series?.kind !== 'series' || period?.kind !== 'periodization') throw new Error('Invalid public chronology');
  let timeline = timelines?.get(series.id);
  if (!timeline) {
    timeline = resolvePublicTimeline(library, series.id, now, indexed);
    timelines?.set(series.id, timeline);
  }
  const offset = timeline.offsets.get(period.id);
  if (offset === undefined) throw new Error('Invalid public chronology');
  const details: Details = { timelineBaseId: timeline.baseId, timelineBaseTitle: timeline.baseTitle };
  if (node.kind === 'periodization') {
    details.relativeYears = offset;
    details.timelineBaseYear = offset;
  } else {
    const year = node.published!.value.details?.year;
    if (year !== undefined) details.year = year;
    if (year?.trim()) {
      const converted = timelineYearIn(offset, year);
      if (converted === null) throw new Error('Invalid public chronology');
      details.timelineBaseYear = converted;
    }
  }
  return details;
}
export function toReader(library: PublicReadLibrary, id: string, now: number): ReaderNode | null {
  library = atTime(library, now);
  return projectReader(library, id, now);
}
/** Reuse a first-seen ID index only inside multi-node public tree projection. */
function projectReader(library: PublicReadLibrary, id: string, now: number,
  indexed?: ReadonlyMap<string, PublicReadNode>, timelines?: PublicTimelines): ReaderNode | null {
  let path: PublicReadNode[];
  try { path = ancestry(library, id, true, indexed); } catch { return null; }
  if (!canReadPublished(path.map(n => ({ isPublic: n.isPublic, publicSinceEpochMs: n.publicSince })),
      path.every(n => n.published !== null), now)) return null;
  const node = path[path.length - 1];
  if (!node?.published || node.publicSince === null) return null;
  const published = node.published.value;
  // Metadata-only ancestors/references must never be promoted to documents.
  if ((hasIndependentBody(node.kind) && typeof published.body !== 'string') || published.details === undefined) return null;
  // Only fields explicitly designed for readers may cross the API boundary.
  // In particular, category presets are AUTHOR metadata, even if category is public.
  const details: Details = {};
  if (node.kind === 'tip') {
    if (published.details.tags !== undefined) {
      details.tags = JSON.stringify(parseTipTags(published.details.tags));
    }
    if (published.details.relatedTipIds !== undefined) {
      const related = parseTipRelationIds(published.details.relatedTipIds).flatMap(targetId => {
        const target = readableReference(library, targetId, 'tip', now, indexed);
        return target ? [{ id: target.id, title: target.published!.value.title }] : [];
      });
      details.relatedTips = JSON.stringify(related);
    }
  }
  if (node.kind === 'word') {
    if (published.details.meanings !== undefined) {
      const ownerLanguage = path[path.length - 2];
      const publishedClasses = ownerLanguage?.kind === 'language' && ownerLanguage.published
        ? parseLanguageWordClasses(ownerLanguage.published.value.details?.wordClasses ?? '[]','published') : [];
      details.meanings = JSON.stringify(parseWordMeanings(published.details.meanings)
        .map(meaning => publicMeaning(library, meaning, now, publishedClasses, published.etymologySpellings, indexed)));
    }
  }
  if (node.kind === 'language') {
    if (published.details.usagePeriod !== undefined) details.usagePeriod = published.details.usagePeriod;
    if (published.details.characters !== undefined) {
      details.characters = JSON.stringify(parseLanguageCharacters(published.details.characters,'published'));
    }
    if (published.details.wordClasses !== undefined) {
      details.wordClasses = JSON.stringify(parseLanguageWordClasses(published.details.wordClasses,'published'));
    }
  }
  // Only this period's PUBLIC snapshot offset enters the public chronology;
  // the draft/other series' reference years must never be exposed.
  Object.assign(details, publicTimelineDetails(library, path, now, indexed, timelines));
  return { id: node.id, kind: node.kind, parentId: node.published.parentId !== undefined ? node.published.parentId : node.parentId,
    order: node.published.order ?? node.order, content: { title: published.title, ...(hasIndependentBody(node.kind)?{body:published.body}:{}), details,
      ...(node.kind === 'chapter' ? { pages: pagesForChapter({body:published.body,pages:published.pages}) } : {}) },
    publicSince: node.publicSince, publishedAt: node.published.publishedAt };
}
export function publicTree(library: PublicReadLibrary, seriesId: string, now: number): ReaderNode[] {
  library = atTime(library, now);
  const series = toReader(library, seriesId, now);
  if (!series || series.kind !== 'series') return [];
  // Walk only descendants of the selected series; unrelated worlds never
  // need public projection or ancestry lookup during this request.
  const children = new Map<string, PublicReadNode[]>();
  const indexed = new Map<string, PublicReadNode>();
  for (const node of library.nodes) {
    // `find()` returns the first ID match; do not change that behavior.
    if (!indexed.has(node.id)) indexed.set(node.id, node);
    const parentId = node.published?.parentId !== undefined ? node.published.parentId : node.parentId;
    if (!parentId) continue;
    const siblings = children.get(parentId) ?? [];
    siblings.push(node);
    children.set(parentId, siblings);
  }
  const timelines: PublicTimelines = new Map();
  const result: ReaderNode[] = [series];
  const visited = new Set<string>([seriesId]);
  const queue = [seriesId];
  for (let index = 0; index < queue.length; index++) {
    for (const child of children.get(queue[index]!) ?? []) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      const readable = projectReader(library, child.id, now, indexed, timelines);
      if (!readable) continue;
      result.push(readable);
      queue.push(child.id);
    }
  }
  return result.sort((a,b) => a.order - b.order || a.content.title.localeCompare(b.content.title));
}
/** Scope follows the public ancestry, not the author's mutable hierarchy.
 * A document is required only for a visible description, search or detail. */
export function publicScreenPlan(library: PublicReadLibrary, read: PublicScreenRead, now: number):
  { rootId:string; descendants:Kind[]; documents:Kind[]; targetDocument:boolean } | null {
  library = atTime(library, now);
  let path: PublicReadNode[];
  try { path=publicAncestorsOf(library,read.targetId); } catch { return null; }
  const target=path.at(-1);
  if (!target || target.id!==read.targetId || path[0]?.id!==read.id || path[0].kind!=='series' ||
      path.some((node,i)=>parentKinds[node.kind] !== (path[i-1]?.kind ?? null) ||
        (node.published?.parentId !== undefined ? node.published.parentId : node.parentId) !== (path[i-1]?.id ?? null)) ||
      !canReadPublished(path.map(node=>({isPublic:node.isPublic,publicSinceEpochMs:node.publicSince})),path.every(node=>node.published!==null),now)) return null;
  const plan=(descendants:Kind[],documents:Kind[],targetDocument=true,rootId=target.id)=>({rootId,descendants,documents,targetDocument});
  switch(read.view){
    case 'stories':
      if(target.kind==='series')return plan(['volume','part','chapter'],['volume'],false);
      if(target.kind==='volume')return plan(['part','chapter'],['part']);
      if(target.kind==='part')return plan(['chapter'],['chapter']);
      break;
    case 'setting-tags':
      if(target.kind==='series')return plan(['category','tip'],['tip'],false);
      break;
    case 'settings':
      if(target.kind==='series')return plan(['category','tip'],['category'],false);
      if(target.kind==='category')return plan(['tip','tipSection'],['tip','tipSection']);
      break;
    case 'dictionaries':
      if(target.kind==='series')return plan(['language','word'],['language'],false);
      if(target.kind==='language')return plan(['word','grammar'],['word']);
      break;
    case 'timeline':
      if(target.kind==='series')return plan(['periodization','event'],['event'],false);
      break;
    case 'detail':
      if(target.kind==='chapter')return plan(['volume','part','chapter'],[],true,read.id);
      if(target.kind==='tip')return plan(['tipSection'],['tipSection']);
      if(target.kind==='language')return plan(['grammar'],[]);
      if(target.kind==='periodization')return plan(['event'],[]);
      if(['tipSection','word','grammar','event'].includes(target.kind))return plan([],[]);
  }
  return null;
}
/** Shared final allowlist for PostgreSQL and the read-only legacy library. */
export function publicScreen(library: PublicReadLibrary, read: PublicScreenRead, now: number): ReaderScreenNode[] {
  library = atTime(library, now);
  const plan=publicScreenPlan(library,read,now);
  if(!plan)return [];
  const indexed=new Map(library.nodes.map(node=>[node.id,node]));
  const children=new Map<string,PublicReadNode[]>();
  for(const node of library.nodes){
    const parent=node.published?.parentId!==undefined?node.published.parentId:node.parentId;
    if(parent===null)continue;
    const siblings=children.get(parent)??[];siblings.push(node);children.set(parent,siblings);
  }
  const selected=new Set(publicAncestorsOf(library,read.targetId).map(node=>node.id));
  const queue=[plan.rootId],visited=new Set(queue);
  for(let i=0;i<queue.length;i++){
    const parent=indexed.get(queue[i]!);
    for(const node of children.get(queue[i]!)??[]){
      if(visited.has(node.id)||!plan.descendants.includes(node.kind)||parentKinds[node.kind]!==parent?.kind||!readableReference(library,node.id,node.kind,now,indexed))continue;
      visited.add(node.id);selected.add(node.id);queue.push(node.id);
    }
  }
  const timelines: PublicTimelines = new Map();
  const result:ReaderScreenNode[]=[];
  for(const id of selected){
    const node=indexed.get(id)!;
    const snapshot=node.published!;
    if(node.publicSince===null)return [];
    const details:Details={};
    const timelineNode = node.kind === 'periodization' || node.kind === 'event';
    const metadata:ReaderScreenNode={id,kind:node.kind,parentId:snapshot.parentId!==undefined?snapshot.parentId:node.parentId,
      order:snapshot.order??node.order,publicSince:node.publicSince,publishedAt:snapshot.publishedAt,content:{title:snapshot.value.title,details}};
    if(read.view==='setting-tags' && node.kind==='tip'){
      const tags=snapshot.value.details?.tags;
      if(tags!==undefined)details.tags=JSON.stringify(parseTipTags(tags));
    } else if((id===read.targetId&&plan.targetDocument)||plan.documents.includes(node.kind)){
      const document=projectReader(library, id, now, indexed, timelines);
      if(!document)return [];
      if(read.view==='detail'&&id===read.targetId){result.push(document);continue;}
      const source=document.content.details;
      if (timelineNode) Object.assign(details, source);
      if(node.kind==='tip'&&source.tags!==undefined)details.tags=source.tags;
      if(node.kind==='word'&&source.meanings!==undefined){
        const meanings=JSON.parse(source.meanings) as WordMeaning[];
        details.meanings=JSON.stringify(meanings.map(m=>({definition:m.definition,...(m.partOfSpeech?{partOfSpeech:m.partOfSpeech}:{})})));
      }
      if(node.kind==='language'){
        if(source.usagePeriod!==undefined)details.usagePeriod=source.usagePeriod;
        if(id===read.targetId&&source.characters!==undefined)details.characters=source.characters;
      }
      if (document.content.body!==undefined) metadata.content.body=document.content.body;
    } else if (timelineNode) {
      Object.assign(details, publicTimelineDetails(library, ancestry(library, id, true, indexed), now, indexed, timelines));
    }
    result.push(metadata);
  }
  return result.sort((a,b)=>a.order-b.order||a.content.title.localeCompare(b.content.title));
}
type SummaryNode = Pick<ReaderScreenNode,'id'|'kind'|'parentId'> & {
  authorStatus?: 'private'|'unpublished';
  publicSince: number | null;
  publishedAt: number | null;
};
export interface PublicChildSummary<T extends SummaryNode = ReaderNode> {
  count: number;
  latestPublication: T | null;
  latestUpdate: T | null;
}
/** Count children visible in this reader scope. Only live publications can
 * supply either latest link, even when an author can see additional drafts. */
export function publicChildSummaries<T extends SummaryNode>(tree: readonly T[]): Map<string, PublicChildSummary<T>> {
  const byId = new Map(tree.map(node => [node.id, node]));
  const summaries = new Map<string, PublicChildSummary<T>>();
  for (const node of tree) {
    if (['volume', 'part', 'category', 'language'].includes(node.kind)) {
      summaries.set(node.id, { count: 0, latestPublication: null, latestUpdate: null });
    }
  }
  function add(parent: T, node: T) {
    const summary = summaries.get(parent.id)!;
    summary.count++;
    if (node.authorStatus || node.publicSince == null || node.publishedAt == null) return;
    const publication = summary.latestPublication;
    const update = summary.latestUpdate;
    if (publication?.publicSince == null || node.publicSince > publication.publicSince ||
        (node.publicSince === publication.publicSince && node.id < publication.id)) summary.latestPublication = node;
    if (update?.publishedAt == null || node.publishedAt > update.publishedAt ||
        (node.publishedAt === update.publishedAt && node.id < update.id)) summary.latestUpdate = node;
  }
  for (const node of tree) {
    const parent = node.parentId === null ? undefined : byId.get(node.parentId);
    if (!parent) continue;
    if (node.kind === 'chapter' && parent.kind === 'part') {
      add(parent, node);
      const volume = parent.parentId === null ? undefined : byId.get(parent.parentId);
      if (volume?.kind === 'volume') add(volume, node);
    } else if ((node.kind === 'tip' && parent.kind === 'category') ||
               (node.kind === 'word' && parent.kind === 'language')) add(parent, node);
  }
  return summaries;
}
export function publicSeries(library: PublicReadLibrary, now: number): ReaderNode[] {
  library = atTime(library, now);
  // Share first-ID-match lookup across series candidates, as in publicTree.
  const indexed = new Map<string, PublicReadNode>();
  for (const node of library.nodes) if (!indexed.has(node.id)) indexed.set(node.id, node);
  return library.nodes.filter(n => n.kind === 'series')
    .map(n => projectReader(library, n.id, now, indexed))
    .filter((n): n is ReaderNode => n !== null)
    .sort((a, b) => a.order - b.order || a.content.title.localeCompare(b.content.title, 'ja'));
}
/**
 * Recent public content is projected through the same ancestor/snapshot gate as
 * individual item URLs. Never derive it from draft.updatedAt or raw node titles.
 */
export function publicRecent(library: PublicReadLibrary, now: number, limit = 10): RecentReaderNode[] {
  library = atTime(library, now);
  const recentKinds: ReadonlySet<Kind> = new Set(['chapter', 'tip', 'tipSection', 'word', 'grammar', 'event']);
  const safeLimit = Number.isSafeInteger(limit) ? Math.max(0, Math.min(limit, 50)) : 10;
  if (safeLimit === 0) return [];
  // Reuse the first ID match across recent candidates and their ancestors.
  const indexed = new Map<string, PublicReadNode>();
  for (const node of library.nodes) if (!indexed.has(node.id)) indexed.set(node.id, node);
  // Published timestamps determine recent order, so evaluate the newest
  // candidates first rather than projecting every old or unpublished item.
  const candidates = library.nodes.filter(node => recentKinds.has(node.kind) && node.published !== null)
    .sort((a,b) => b.published!.publishedAt - a.published!.publishedAt || a.id.localeCompare(b.id));
  const timelines: PublicTimelines = new Map();
  const recent: RecentReaderNode[] = [];
  for (const candidate of candidates) {
    const node = projectReader(library, candidate.id, now, indexed, timelines);
    if (node) {
      // The public ancestry has already passed the effective-publication gate.
      // Keep the configured start separate from the public snapshot's update time.
      const root = ancestry(library, node.id, true, indexed)[0];
      if (root?.kind === 'series' && root.published) {
        recent.push({ ...node, seriesId: root.id, seriesTitle: root.published.value.title });
      }
    }
    if (recent.length === safeLimit) break;
  }
  return recent;
}
export function managedList(library: Library): NovelNode[] { return clone(library.nodes.filter(n => n.deletedAt == null).map(n => ({...n, draftUpdatedAt: n.draftUpdatedAt ?? null, createdAt: n.createdAt ?? null}))); }
