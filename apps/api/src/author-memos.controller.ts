import { BadRequestException, Body, Controller, Delete, Get, Header, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthorGuard } from './author.guard';
import { AuthorMemosService, validateMemo } from './author-memos.service';

@Controller('admin/memos')
@UseGuards(AuthorGuard)
export class AuthorMemosController {
  constructor(private readonly memos: AuthorMemosService) {}

  @Get()
  async list() { return this.memos.list(); }

  @Post()
  async create(@Body() raw: unknown) {
    return this.memos.create(validateMemo(raw));
  }

  @Patch(':id')
  async edit(@Param('id') id: string, @Body() raw: unknown) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new BadRequestException('更新データが不正です。');
    }
    const data = raw as Record<string, unknown>;
    return this.memos.edit(id,data.expectedRevision as number,validateMemo(data));
  }
}

@Controller('admin/series/:seriesId/memos')
@UseGuards(AuthorGuard)
export class SeriesAuthorMemosController {
  constructor(private readonly memos: AuthorMemosService) {}

  @Get()
  @Header('Cache-Control','no-store')
  async list(@Param('seriesId') seriesId: string) { return this.memos.list(seriesId); }

  @Get(':id')
  @Header('Cache-Control','no-store')
  async get(@Param('seriesId') seriesId: string,@Param('id') id: string) { return this.memos.get(id,seriesId); }

  @Post()
  async create(@Param('seriesId') seriesId: string,@Body() raw: unknown) {
    return this.memos.create(validateMemo(raw),seriesId);
  }

  @Patch(':id')
  async edit(@Param('seriesId') seriesId: string,@Param('id') id: string,@Body() raw: unknown) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new BadRequestException('更新データが不正です。');
    const data = raw as Record<string,unknown>;
    return this.memos.edit(id,data.expectedRevision as number,validateMemo(data),seriesId);
  }

  @Delete(':id')
  async remove(@Param('seriesId') seriesId: string,@Param('id') id: string,@Body() raw: {expectedRevision?: number}) {
    return this.memos.remove(id,raw?.expectedRevision as number,seriesId);
  }
}
