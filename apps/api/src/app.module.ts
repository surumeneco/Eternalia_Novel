import { AuthorReaderController } from './author-reader.controller';
import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { AuthController } from './auth.controller';
import { AcceptanceNodesController, AdminNodesController } from './admin-nodes.controller';
import { SeriesAuthorMemosController } from './author-memos.controller';
import { AuthorOrderController } from './author-order.controller';
import { CommonMastersController, SeriesTagsController } from './common-masters.controller';
import { AuthorMemosService } from './author-memos.service';
import { CommonMastersService } from './common-masters.service';
import { AuthorGuard } from './author.guard';
import { DiscordAuthService } from './discord-auth.service';
import { LibraryStorageService } from './library-storage.service';
import { PostgresLibraryService } from './postgres-library.service';
import { PublicSeriesController } from './public-series.controller';
import { PublicPathController } from './public-path.controller';
import { PublicClock } from './public-clock.service';

@Module({
  controllers: [
    ...(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB==='1' && process.env.NODE_ENV!=='production' ? [AcceptanceNodesController] : []),
    HealthController, AuthorReaderController, PublicSeriesController, PublicPathController, AuthController, AdminNodesController, AuthorOrderController, CommonMastersController, SeriesAuthorMemosController, SeriesTagsController],
  providers: [
    PostgresLibraryService, LibraryStorageService,
    DiscordAuthService, AuthorGuard, AuthorMemosService, CommonMastersService, PublicClock,
  ],
})
export class AppModule {}
