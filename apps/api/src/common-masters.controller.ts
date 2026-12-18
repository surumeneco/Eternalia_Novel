import {
  Body, Controller, Delete, Get, Header, Param, Patch, Post, UseGuards,
} from '@nestjs/common';
import { AuthorGuard } from './author.guard';
import { CommonMastersService } from './common-masters.service';

@Controller('admin/masters/classifications')
@UseGuards(AuthorGuard)
export class CommonMastersController {
  constructor(private readonly masters: CommonMastersService) {}

  @Get()
  async list() { return this.masters.list('classifications'); }

  @Post()
  async create(@Body() data: unknown) {
    return this.masters.create('classifications',data);
  }

  @Patch(':id')
  async edit(@Param('id') id: string, @Body() data: unknown) {
    return this.masters.edit('classifications',id,data);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Body() data: {expectedRevision?: unknown}) {
    return this.masters.remove('classifications',id,data?.expectedRevision);
  }
}

@Controller('admin/series/:seriesId/masters/tags')
@UseGuards(AuthorGuard)
export class SeriesTagsController {
  constructor(private readonly masters: CommonMastersService) {}

  @Get()
  @Header('Cache-Control','no-store')
  async list(@Param('seriesId') seriesId: string) { return this.masters.list('tags',seriesId); }

  @Post()
  async create(@Param('seriesId') seriesId: string,@Body() data: unknown) {
    return this.masters.create('tags',data,seriesId);
  }

  @Patch(':id')
  async edit(@Param('seriesId') seriesId: string,@Param('id') id: string,@Body() data: unknown) {
    return this.masters.edit('tags',id,data,seriesId);
  }

  @Delete(':id')
  async remove(@Param('seriesId') seriesId: string,@Param('id') id: string,@Body() data: {expectedRevision?: unknown}) {
    return this.masters.remove('tags',id,data?.expectedRevision,seriesId);
  }
}
