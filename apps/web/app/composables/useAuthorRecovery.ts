import { ref, watch } from 'vue';

// The authenticated editor supplies the scope after reading its own server
// baseline. A recovery never issues a write or changes publication state.
export const authorRecoveryPrefix = 'eternalia:author-input:';
const overflowMarker = 'indexed:';
function overflow(id:string, value?:string | null):Promise<string|null> {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('eternalia-author-input',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('drafts');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction('drafts',value===undefined?'readonly':'readwrite');
      const store=tx.objectStore('drafts');
      const request=value===undefined ? store.get(id) : value===null ? store.delete(id) : store.put(value,id);
      tx.oncomplete=()=>{ db.close(); resolve(typeof request.result==='string'?request.result:null); };
      tx.onabort=()=>{ db.close(); reject(tx.error); };
    };
  });
}
export function clearAuthorInput(key:string) {
  const previous=sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  if(previous?.startsWith(overflowMarker)) void overflow(previous,null).catch(()=>{});
}
export function useAuthorRecovery<T>(capture:()=>T|null, apply:(value:T)=>void|Promise<void>) {
  const failed=ref(false), available=ref(false);
  let active='', pending:T|null=null, generation=0;
  function discard() {
    available.value=false;
    pending=null;
    generation++;
    try { if(active)clearAuthorInput(active); failed.value=false; }
    catch { failed.value=true; }
  }
  async function write(raw:string|null) {
    if(!active)return;
    if(raw===null){ if(!available.value)discard(); return; }
    const key=active, current=++generation;
    try {
      const previous=sessionStorage.getItem(key);
      try { sessionStorage.setItem(key,raw); }
      catch {
        // Long manuscripts can exceed the tab storage quota. Only the tab
        // holding this random reference can resume the larger document.
        const id=previous?.startsWith(overflowMarker)?previous:overflowMarker+crypto.randomUUID();
        await overflow(id,raw);
        if(current!==generation || key!==active){
          if(sessionStorage.getItem(key)!==id)await overflow(id,null);
          return;
        }
        sessionStorage.setItem(key,id);
      }
      if(previous?.startsWith(overflowMarker)&&sessionStorage.getItem(key)!==previous)
        void overflow(previous,null).catch(()=>{});
      failed.value=false;
    } catch { if(current===generation)failed.value=true; }
  }
  async function start(scope:string) {
    const key=authorRecoveryPrefix+scope;
    active=key;
    pending=null;
    available.value=false;
    const current=++generation;
    try {
      let raw=sessionStorage.getItem(key);
      if(raw?.startsWith(overflowMarker))raw=await overflow(raw);
      if(current!==generation)return;
      if(raw) {
        pending=JSON.parse(raw) as T;
        available.value=true;
      } else {
        const input=capture();
        if(input!==null)await write(JSON.stringify(input));
      }
    } catch { failed.value=true; }
  }
  async function restore() {
    if(!pending)return;
    try {
      await apply(pending);
      pending=null;
      available.value=false;
      const input=capture();
      await write(input===null?null:JSON.stringify(input));
    } catch { failed.value=true; }
  }
  watch(()=>{ const input=capture(); return input===null?null:JSON.stringify(input); },raw=>{
    if(!active)return;
    if(raw!==null){ available.value=false;pending=null; }
    void write(raw);
  });
  function leave() { discard(); active=''; }
  return {available,failed,restore,discard,start,leave};
}
