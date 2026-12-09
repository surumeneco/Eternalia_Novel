import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { publicRecent, publicSeries, publicTree, publicScreen, publicScreenViews, type PublicScreenRead, type PublicScreenView, toReader } from '@eternalia/contracts';
import { LibraryStorageService } from './library-storage.service';
import { PublicClock } from './public-clock.service';

@Controller('public')
export class PublicSeriesController {
  constructor(
    private readonly library: LibraryStorageService,
    private readonly clock: PublicClock,
  ) {}

  @Get('recent')
  async recent() {
    const now = this.clock.now();
    return publicRecent(await this.library.readPublic({mode:'recent'},now), now, 12);
  }

  @Get('series')
  async list() {
    const now = this.clock.now();
    return publicSeries(await this.library.readPublic({mode:'series'},now), now);
  }

  @Get('series/:id/tree')
  async tree(@Param('id') id: string) {
    const now = this.clock.now();
    const nodes = publicTree(await this.library.readPublic({mode:'tree',id},now), id, now);
    if (!nodes.length) throw new NotFoundException('公開項目が見つかりません。');
    return nodes;
  }

  @Get('series/:id/screen/:view/:targetId')
  async screen(@Param('id') id:string,@Param('view') view:string,@Param('targetId') targetId:string) {
    if(!publicScreenViews.includes(view as PublicScreenView))throw new NotFoundException('公開項目が見つかりません。');
    const now=this.clock.now(),read:PublicScreenRead={mode:'screen',id,view:view as PublicScreenView,targetId};
    const nodes=publicScreen(await this.library.readPublic(read,now),read,now);
    if(!nodes.length)throw new NotFoundException('公開項目が見つかりません。');
    return nodes;
  }

  @Get('items/:id')
  async item(@Param('id') id: string) {
    const now = this.clock.now();
    const item = toReader(await this.library.readPublic({mode:'item',id},now), id, now);
    if (!item) throw new NotFoundException('公開項目が見つかりません。');
    return item;
  }
}
