import { isDeepStrictEqual as equal } from 'node:util';
const at = Date.UTC(2026,11,6);
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const graph = [['series',null],['volume',1],['part',2],['chapter',3],['category',1],['tip',5],['tipSection',6],['language',1],['word',8],['grammar',8],['periodization',1],['event',11],['category',1]];
const content = (title, body='本文') => ({title,body,details:{}});
export function observeRepublication(d) {
  const out = Object.fromEntries(['保存済み版の再公開','予約版固定','日時変更のみ','子孫と別対象不変','公開版なしと競合拒否','所属反映'].map(k=>['出力.'+k,true]));
  const get = (db,n) => db.nodes.find(x=>x.id===id(n));
  const set = (db,n,visible,date,time) => d.setVisibility(db,id(n),get(db,n).revision,visible,date,time);
  const edit = (db,n,title,time) => d.editNode(db,id(n),get(db,n).revision,content(title),time);
  let original=d.newLibrary();
  for (const [i,[kind,parent]] of graph.entries()) {
    original=d.createNode(original,{id:id(i+1),kind,parentId:parent===null?null:id(parent),content:content(kind+i),now:at});
    original=d.publishNode(original,id(i+1),get(original,i+1).revision,at+1000);
  }
  // All twelve independently publishable kinds, including parent nodes and Word.
  for (let n=1;n<=12;n++) {
    const old=get(original,n).published;
    let db=set(original,n,false,null,at+2000);
    out['出力.日時変更のみ'] &&= equal(get(db,n).published,old) && d.toReader(db,id(n),at+2000)===null;
    db=edit(db,n,'current-'+n,at+3000);
    const before=get(db,n), previous=structuredClone(db);
    const reopened=set(db,n,true,at+6000,at+4000);
    const after=get(reopened,n);
    out['出力.保存済み版の再公開'] &&= after.isPublic && after.published.value.title==='current-'+n && after.published.sourceRevision===before.revision && after.published.publishedAt===at+4000 && after.draftUpdatedAt===before.draftUpdatedAt && after.revision===before.revision+1 && equal(db,previous);
    out['出力.子孫と別対象不変'] &&= equal(reopened.nodes.filter(x=>x.id!==id(n)),previous.nodes.filter(x=>x.id!==id(n)));
    const later=edit(reopened,n,'later-'+n,at+5000);
    out['出力.予約版固定'] &&= d.toReader(later,id(n),at+5999)===null && d.toReader(later,id(n),at+6000)?.content.title==='current-'+n;
    const redated=set(later,n,true,at+8000,at+7000);
    out['出力.日時変更のみ'] &&= equal(get(redated,n).published,after.published) && d.toReader(redated,id(n),at+7999)===null && d.toReader(redated,id(n),at+8000)?.content.title===after.published.value.title;
    // Reject an optimistic-concurrency conflict without changing the input.
    let rejected=false;try {d.setVisibility(db,id(n),before.revision-1,true,null,at+4000);} catch(e){rejected=e.code==='conflict';}
    out['出力.公開版なしと競合拒否'] &&= rejected&&equal(db,previous);
    let invalid=false;try {d.setVisibility(db,id(n),before.revision,true,-1,at+4000);} catch(e){invalid=e.code==='bad-request';}
    out['出力.公開版なしと競合拒否'] &&= invalid&&equal(db,previous);
  }
  // Private child flag and saved draft remain private even after a parent is reopened.
  let db=set(original,4,false,null,at+2000);db=edit(db,4,'private chapter',at+3000);
  db=set(db,3,false,null,at+4000);db=edit(db,3,'new part',at+5000);const child=structuredClone(get(db,4));
  db=set(db,3,true,null,at+6000);
  out['出力.子孫と別対象不変'] &&= equal(get(db,4),child)&&d.toReader(db,id(4),at+6000)===null;
  // A moved Tip is projected through its newly saved category only on re-publication.
  db=set(original,6,false,null,at+2000);db=d.moveTip(db,id(6),get(db,6).revision,id(13),at+3000);
  const beforeMoveSnapshot=get(db,6).published;
  db=set(db,6,true,null,at+4000);
  out['出力.所属反映'] &&= beforeMoveSnapshot.parentId===id(5)&&get(db,6).published.parentId===id(13)&&d.toReader(db,id(6),at+4000)?.parentId===id(13);
  // Visibility-only API cannot activate a never-published item. Preserve word snapshot-only behavior.
  db=d.createNode(original,{id:id(14),kind:'word',parentId:id(8),content:content('private word'),isPublic:false,now:at});
  const noSnapshot=structuredClone(db);let missing=false;try{set(db,14,true,null,at+2000);}catch(e){missing=e.code==='bad-request';}
  out['出力.公開版なしと競合拒否'] &&= missing&&equal(db,noSnapshot);
  db=d.publishNode(db,id(14),get(db,14).revision,at+2000);
  out['出力.子孫と別対象不変'] &&= !get(db,14).isPublic&&d.toReader(db,id(14),at+2000)===null;
  console.log('PB18 observation',JSON.stringify(out));return out;
}
