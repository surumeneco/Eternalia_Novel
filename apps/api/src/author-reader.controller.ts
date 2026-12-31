import { Controller, Get, Header, NotFoundException, Param, UseGuards } from '@nestjs/common';
import {
  publicPath, publicRecent, publicScreen, publicScreenViews, publicSeries, publicTree, toReader,
  type PublicRead, type PublicScreenView, type PublicReadNode,
} from '@eternalia/contracts';
import { AuthorGuard } from './author.guard';
import { PostgresLibraryService } from './postgres-library.service';
import { PublicClock } from './public-clock.service';

/** Read-only, author-only view. Keep a live edition (including a scheduled
 * replacement's outgoing edition). Supply saved drafts for inaccessible items.
 * The projection never returns author fields, tag IDs, presets or memos. */
@Controller('admin/reader')
@UseGuards(AuthorGuard)
export class AuthorReaderController {
  constructor(private readonly storage:PostgresLibraryService, private readonly clock:PublicClock) {}

  private async project(read:PublicRead) {
    const now=this.clock.now();
    const library=await this.storage.readAuthorReader(read);
    const index=new Map(library.nodes.map(n=>[n.id,n]));
    const hidden=new Map<string,'private'|'unpublished'>();
    function available(id:string,seen=new Set<string>()):boolean {
      const n=index.get(id);
      if(!n||seen.has(id)||!n.isPublic||!n.published||n.publicSince===null)return false;
      const previous=n.publicSince>now?n.previous:undefined;
      if(n.publicSince>now&&!previous)return false;
      const snapshot=previous?.snapshot??n.published;
      const parent=snapshot.parentId===undefined?n.parentId:snapshot.parentId;
      return parent===null||available(parent,seen.add(id));
    }
    const nodes:PublicReadNode[]=library.nodes.map(n=>{
      if(available(n.id))return n;
      hidden.set(n.id,n.published?'private':'unpublished');
      const edited=Math.min(n.draftUpdatedAt??n.updatedAt,now);
      return {id:n.id,kind:n.kind,parentId:n.parentId,order:n.order,isPublic:true,publicSince:now,
        published:{value:n.draft,publishedAt:edited}};
    });
    const view={nodes};
    // The projection needs a readable snapshot and an ordering timestamp.
    // Never expose those stand-ins as either date of a public edition.
    const mark=<T extends {id:string;publishedAt:number}>(node:T)=>{
      const authorStatus=hidden.get(node.id);
      return authorStatus?{...node,authorStatus,draftUpdatedAt:node.publishedAt,publicSince:null,publishedAt:null}:node;
    };
    if(read.mode==='series')return publicSeries(view,now).map(mark);
    if(read.mode==='recent')return publicRecent(view,now,12).map(mark);
    if(read.mode==='item'){
      const item=toReader(view,read.id,now);
      if(item)return mark(item);
    } else {
      const results=read.mode==='screen'?publicScreen(view,read,now):read.mode==='tree'?publicTree(view,read.id,now):
        read.mode==='path'?publicPath(view,read.id,now):[];
      if(results.length)return results.map(mark);
    }
    throw new NotFoundException('項目が見つかりません。');
  }
  @Get('series/:id/chapters/:targetId/navigation') @Header('Cache-Control','private, no-store')
  async navigation(@Param('id') id:string,@Param('targetId') targetId:string){
    const result=await this.project({mode:'screen',id,view:'detail',targetId});
    if(!Array.isArray(result)||!result.some(n=>n.id===targetId&&n.kind==='chapter'))throw new NotFoundException();
    const path=new Set([targetId]);
    let item=result.find(n=>n.id===targetId);
    while(item?.parentId&&!path.has(item.parentId)){
      const parent=item.parentId;
      path.add(parent);
      item=result.find(n=>n.id===parent);
    }
    return result.filter(n=>path.has(n.id)||!('authorStatus' in n))
      .map(n=>({...n,content:{title:n.content.title,details:{}}}));
  }
  @Get('series') @Header('Cache-Control','private, no-store')
  series(){return this.project({mode:'series'});}
  @Get('recent') @Header('Cache-Control','private, no-store')
  recent(){return this.project({mode:'recent'});}
  @Get('items/:id') @Header('Cache-Control','private, no-store')
  item(@Param('id') id:string){return this.project({mode:'item',id});}
  @Get('items/:id/path') @Header('Cache-Control','private, no-store')
  path(@Param('id') id:string){return this.project({mode:'path',id});}
  @Get('series/:id/tree') @Header('Cache-Control','private, no-store')
  tree(@Param('id') id:string){return this.project({mode:'tree',id});}
  @Get('series/:id/screen/:view/:targetId') @Header('Cache-Control','private, no-store')
  screen(@Param('id') id:string,@Param('view') view:string,@Param('targetId') targetId:string){
    if(!publicScreenViews.includes(view as PublicScreenView))throw new NotFoundException();
    return this.project({mode:'screen',id,view:view as PublicScreenView,targetId});
  }
}
