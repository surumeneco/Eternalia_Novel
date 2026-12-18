import assert from 'node:assert/strict';
import {observeProfile} from './profile-observer.mjs';
import {newLibrary,createNode,editNode,publishNode,toReader,publicTree,setVisibility} from '../../../../../../packages/contracts/src/index';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){
 const now=1000, s='10000000-0000-4000-8000-000000000001',l='10000000-0000-4000-8000-000000000002',other='10000000-0000-4000-8000-000000000003';
 assert.throws(()=>createNode(newLibrary(),{id:s,kind:'series',content:{title:'World',body:'',details:{usagePeriod:'別種別秘密'}},now}),{code:'bad-request'});
 let db=createNode(newLibrary(),{id:s,kind:'series',content:{title:'World',body:'',details:{}},now});
 db=createNode(db,{id:l,kind:'language',parentId:s,content:{title:'Language',body:'概要',details:{usagePeriod:'古代',characters:'[]',wordClasses:'[]'}},now});
 db=createNode(db,{id:other,kind:'language',parentId:s,content:{title:'Hidden language',body:'',details:{usagePeriod:'非公開秘密'}},now});
 const unpublished=toReader(db,l,now)===null;db=publishNode(db,s,1,now);db=publishNode(db,l,1,now);const before=toReader(db,l,now+1)?.content.details.usagePeriod;
 db=editNode(db,l,db.nodes.find(n=>n.id===l)!.revision,{title:'Language',body:'概要',details:{usagePeriod:'下書き秘密',characters:'[]',wordClasses:'[]'}},now+2);
 const nodes=publicTree(db,s,now+3),unchanged=toReader(db,l,now+3)?.content.details.usagePeriod;
 const result=await observeProfile(nodes);
 db=publishNode(db,l,db.nodes.find(n=>n.id===l)!.revision,now+4);const updated=toReader(db,l,now+5)?.content.details.usagePeriod;
 db=setVisibility(db,s,db.nodes.find(n=>n.id===s)!.revision,false,now+5,now+5);
 const projection=unpublished&&before==='古代'&&unchanged==='古代'&&updated==='下書き秘密'&&!JSON.stringify(nodes).includes('秘密')&&nodes.every(n=>n.id!==other)&&toReader(db,l,now+6)===null;
 console.log('language projection',JSON.stringify({before,unchanged,updated,projection}));return {...result,'出力.公開投影':projection};
}};}
