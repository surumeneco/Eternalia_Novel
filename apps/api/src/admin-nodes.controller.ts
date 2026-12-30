import { invalidInput } from './author-input-error';
/**
 * Protected author CRUD over PostgreSQL transactions.
 * No browser-held key, mock login or trust in client-supplied user IDs.
 */
import {
  BadRequestException, Body, ConflictException, Controller, Get, HttpCode,
  NotFoundException, Param, Patch, Post, Query, Res, UseGuards,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  createNode, editNode, isKind, isMaterialReferenceKind, managedList, moveTip, publishNode, setVisibility, softDeleteNode,
  type Content, type DomainError, type Kind,
} from '@eternalia/contracts';
import { AuthorGuard } from './author.guard';
import { AuthorMemosService } from './author-memos.service';
import { LibraryStorageService } from './library-storage.service';

function record(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new BadRequestException('JSONオブジェクトが必要です。');
  }
  return input as Record<string,unknown>;
}
function translate(error: unknown): never {
  const value = error as Partial<DomainError> | null;
  if (value && typeof value.message === 'string') {
    if (value.code === 'bad-request') {
      throw value.reason ? invalidInput(value.reason,value.message) : new BadRequestException(value.message);
    }
    if (value.code === 'not-found') throw new NotFoundException(value.message);
    if (value.code === 'conflict') throw new ConflictException(value.message);
    if (value.code === 'duplicate-spelling') throw new ConflictException({
      code: 'duplicate-spelling', message: value.message, existingWordId: value.existingWordId,
    });
  }
  throw error;
}
async function withinDomain<T>(work: () => Promise<T>): Promise<T> {
  try { return await work(); } catch (error) { return translate(error); }
}

@Controller('admin')
@UseGuards(AuthorGuard)
export class AdminNodesController {
  constructor(private readonly storage: LibraryStorageService, private readonly memos: AuthorMemosService) {}

  @Get('series/:id/context')
  async seriesContext(@Param('id') id: string, @Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    response.setHeader('Cache-Control', 'no-store');
    return { id, name: await this.storage.readSeriesName(id) };
  }

  @Get('series/:seriesId/editor-entry/:kind/:id')
  async editorEntry(@Param('seriesId') seriesId: string, @Param('kind') kind: string, @Param('id') id: string,
    @Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    response.setHeader('Cache-Control', 'no-store');
    if (!isKind(kind)) throw new BadRequestException('種類が不正です。');
    return { admitted: await this.storage.readAdminEditorEntry(seriesId,kind,id) };
  }

  @Get('editor-context')
  async editorContext(@Query('mode') mode:unknown,@Query('kind') kind:unknown,
    @Query('seriesId') seriesId:unknown,@Query('id') id:unknown,
    @Res({passthrough:true}) response:{setHeader(name:string,value:string):void}) {
    if ((mode!=='edit'&&mode!=='create') || !isKind(kind) || typeof seriesId!=='string' || typeof id!=='string') {
      throw new BadRequestException('種類または編集範囲が不正です。');
    }
    const rows=await this.storage.readAdminEditorContext({mode,kind,seriesId,id});
    response.setHeader('X-Eternalia-Server-Time',String(Date.now()));
    response.setHeader('Cache-Control','no-store');
    return rows;
  }

  @Get('series/:seriesId/languages/:languageId/word-input/:part')
  async wordInput(@Param('seriesId') seriesId:string, @Param('languageId') languageId:string,
    @Param('part') part:string, @Res({passthrough:true}) response:{setHeader(name:string,value:string):void}) {
    response.setHeader('Cache-Control','no-store');
    if (part!=='characters' && part!=='origins') throw new NotFoundException();
    const result=await this.storage.readWordInput(seriesId,languageId,part);
    if (!result) throw new NotFoundException();
    return result;
  }

  @Get('grid/:kind')
  async grid(@Param('kind') kind: string, @Query('seriesId') seriesId: unknown,
    @Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    if (!isKind(kind) || (kind === 'series' ? seriesId !== undefined : typeof seriesId !== 'string' || !seriesId)) {
      throw new BadRequestException('種類またはシリーズ範囲が不正です。');
    }
    const rows = await this.storage.readAdminGrid(kind, kind === 'series' ? null : seriesId as string);
    response.setHeader('X-Eternalia-Server-Time', String(Date.now()));
    response.setHeader('Cache-Control', 'no-store');
    return rows;
  }

  @Get('series/:id/publication')
  async publication(@Param('id') id: string,
    @Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    const rows = await this.storage.readAdminManagement(id);
    response.setHeader('X-Eternalia-Server-Time', String(Date.now()));
    response.setHeader('Cache-Control', 'no-store');
    return rows;
  }

  @Get('series/:seriesId/chapters/:chapterId/preview')
  async chapterPreview(@Param('seriesId') seriesId: string, @Param('chapterId') chapterId: string,
    @Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    const chapter = await this.storage.readAdminChapterPreview(seriesId, chapterId);
    response.setHeader('Cache-Control', 'no-store');
    return { chapter };
  }

  @Get('series/:seriesId/references')
  async referenceSearch(@Param('seriesId') seriesId:string,@Query('kind') kind:unknown,@Query('q') q:unknown,
    @Query('excludeId') excludeId:unknown,@Query('offset') offset:unknown,
    @Res({passthrough:true}) response:{setHeader(name:string,value:string):void}) {
    if(kind!=='materials'&&kind!=='memo'&&!isMaterialReferenceKind(kind))throw new BadRequestException('資料の種類が不正です。');
    if((q!==undefined&&typeof q!=='string')||(excludeId!==undefined&&typeof excludeId!=='string'))throw new BadRequestException('検索条件が不正です。');
    if(offset!==undefined && (typeof offset!=='string'||!/^(0|[1-9]\d{0,9})$/.test(offset)))throw new BadRequestException('検索条件が不正です。');
    response.setHeader('Cache-Control','no-store');
    const query=q??'',start=Number(offset??0);
    const matches=kind==='memo'?await this.memos.searchReferences(seriesId,query):await this.storage.searchAuthorReferences(seriesId,kind,query,excludeId);
    response.setHeader('X-Total-Count',String(matches.length));
    return matches.slice(start,start+100);
  }
  @Get('series/:seriesId/references/:kind/:id')
  async referenceDetail(@Param('seriesId') seriesId:string,@Param('kind') kind:string,@Param('id') id:string,
    @Res({passthrough:true}) response:{setHeader(name:string,value:string):void}) {
    if(kind!=='memo'&&!isMaterialReferenceKind(kind))throw new BadRequestException('資料の種類が不正です。');
    response.setHeader('Cache-Control','no-store');
    const entry=kind==='memo'?await this.memos.readReference(seriesId,id):await this.storage.readAuthorReference(seriesId,kind,id);
    return {entry};
  }

  @Post('nodes')
  async create(@Body() raw: unknown) {
    const input = record(raw);
    if (!isKind(input.kind) ||
      (input.parentId !== undefined && input.parentId !== null && typeof input.parentId !== 'string')) {
      throw new BadRequestException('種類または親IDが不正です。');
    }
    const id = randomUUID();
    const content = input.content as Content;
    return withinDomain(async () => {
      await this.storage.mutate(db => createNode(db, {
        id, kind: input.kind as Kind,
        parentId: input.parentId as string | null | undefined,
        content, isPublic: input.isPublic as boolean | undefined, now: Date.now(),
      }));
      return { id };
    });
  }

  @Patch('nodes/:id')
  async edit(@Param('id') id: string, @Body() raw: unknown) {
    const input = record(raw);
    return withinDomain(async () => {
      await this.storage.mutate(db => editNode(
        db, id, input.expectedRevision as number, input.content as Content, Date.now(),
      ));
      return { ok: true };
    });
  }

  @Post('nodes/:id/soft-delete')
  @HttpCode(200)
  async softDelete(@Param('id') id: string, @Body() raw: unknown) {
    const input = record(raw);
    return withinDomain(async () => {
      await this.storage.mutate(db => softDeleteNode(db,id,input.expectedRevision as number,Date.now()));
      return { ok: true };
    });
  }

  @Post('nodes/:id/move-category')
  @HttpCode(200)
  async moveCategory(@Param('id') id: string, @Body() raw: unknown) {
    const input = record(raw);
    return withinDomain(async () => {
      await this.storage.mutate(db => moveTip(
        db, id, input.expectedRevision as number, input.targetCategoryId as string, Date.now(),
      ));
      return { ok: true };
    });
  }

  private publicationTime(input:Record<string,unknown>,now:number) {
    const at=input.publicSince;
    if(input.reservation===true && (typeof at!=='number'||!Number.isSafeInteger(at)||at<=now))
      throw new BadRequestException('予約には未来の日時を指定してください。');
    return at as number|null|undefined;
  }

  @Post('nodes/:id/publish')
  @HttpCode(200)
  async publish(@Param('id') id: string, @Body() raw: unknown) {
    const input = record(raw);
    return withinDomain(async () => {
      const saved = await this.storage.mutate(db => {
        const now=Date.now();
        return publishNode(db,id,input.expectedRevision as number,now,this.publicationTime(input,now));
      });
      return publicationResult(saved, id);
    });
  }

  @Post('nodes/:id/visibility')
  @HttpCode(200)
  async visibility(@Param('id') id: string, @Body() raw: unknown) {
    const input = record(raw);
    return withinDomain(async () => {
      const saved = await this.storage.mutate(db => {
        const now=Date.now();
        return setVisibility(db,id,input.expectedRevision as number,input.isPublic as boolean,
          this.publicationTime(input,now)??null,now);
      });
      return publicationResult(saved, id);
    });
  }
}

function publicationResult(saved: import('@eternalia/contracts').Library, id: string) {
  const row = saved.nodes.find(n => n.id === id)!;
  return { ok: true, id, revision: row.revision, isPublic: row.isPublic,
    publicSince: row.publicSince, publishedAt: row.published?.publishedAt ?? null };
}

// The disposable HTTP fixture compares persisted snapshots across author actions.
@Controller('admin')
@UseGuards(AuthorGuard)
export class AcceptanceNodesController {
  constructor(private readonly storage: LibraryStorageService) {}
  @Get('nodes')
  async list(@Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    const result = managedList(await this.storage.read());
    // Sample the server clock at the end of the same protected read. Preserve
    // the existing array response contract for all author clients.
    response.setHeader('X-Eternalia-Server-Time', String(Date.now()));
    response.setHeader('Cache-Control', 'no-store');
    return result;
  }
}
