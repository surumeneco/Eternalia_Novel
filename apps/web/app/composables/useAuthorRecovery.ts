import { ref, watch } from 'vue';

export const authorRecoveryPrefix = 'eternalia:author-input:';
const marker = 'indexed:';

// When a document outgrows sessionStorage only ciphertext goes to IndexedDB.
// The matching key stays in this tab and is dropped on logout or discard.
function overflow(id:string, value?: ArrayBuffer | null): Promise<ArrayBuffer | undefined> {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('eternalia-author-input',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('drafts');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction('drafts',value===undefined?'readonly':'readwrite');
      const store=tx.objectStore('drafts');
      const request=value===undefined ? store.get(id) : value===null ? store.delete(id) : store.put(value,id);
      tx.oncomplete=()=>{ db.close(); resolve(request.result); };
      tx.onabort=()=>{ db.close(); reject(tx.error); };
    };
  });
}
function removeOverflow(raw:string|null){
  if(raw?.startsWith(marker))void overflow(raw.split(':')[1]!,null).catch(()=>{});
}
export function clearAuthorInput(key:string) {
  removeOverflow(sessionStorage.getItem(key));
  sessionStorage.removeItem(key);
}
async function readInput(raw:string) {
  if(!raw.startsWith(marker))return raw;
  const [,id,secret,nonce]=raw.split(':');
  const bytes=(value:string)=>Uint8Array.from(atob(value),ch=>ch.charCodeAt(0));
  const data=await overflow(id!);
  if(!data)throw new Error('Missing backup');
  const key=await crypto.subtle.importKey('raw',bytes(secret!),'AES-GCM',false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(nonce!)},key,data);
  return new TextDecoder().decode(plain);
}
async function storeLarge(raw:string) {
  const id=crypto.randomUUID(), secret=crypto.getRandomValues(new Uint8Array(32));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt']);
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(raw));
  await overflow(id,data);
  return marker+id+':'+btoa(String.fromCharCode(...secret))+':'+btoa(String.fromCharCode(...iv));
}

export function useRecoveryConfirmation(){
  const {confirm}=useAppDialog();
  const {language}=useUiLocale();
  return (base:number|undefined,current:number|undefined)=>base===current || confirm(language.value==='en'
    ? 'The saved draft changed after this backup. Restore the old input for review? Saving it will replace the newer draft.'
    : '自動保存後に別の編集で更新されています。古い入力を編集欄に復元しますか？ 復元後に保存すると最新の下書きを上書きします。', undefined, 'restore');
}

// Start only after the authenticated route has loaded its own baseline.
// A pending backup and the current editing session must never share a key.
export function useAuthorRecovery<T>(capture:()=>T|null, apply:(value:T)=>void|Promise<void|boolean>) {
  const {confirm}=useAppDialog();
  const {language}=useUiLocale();
  const failed=ref(false), available=ref(false);
  let active='', pending:string[]=[], generation=0;
  function remove(key:string){
    try { if(key)clearAuthorInput(key); }
    catch { failed.value=true; }
  }
  function clearCurrent(){
    generation++;
    if(active)remove(active);
  }
  function discard() {
    const key=pending.shift();
    if(key)remove(key);
    available.value=pending.length>0;
  }
  async function write(raw:string|null) {
    if(!active)return;
    if(raw===null){ clearCurrent(); return; }
    const key=active, current=++generation;
    try {
      const previous=sessionStorage.getItem(key);
      try { sessionStorage.setItem(key,raw); }
      catch {
        const reference=await storeLarge(raw);
        if(current!==generation || key!==active || sessionStorage.getItem(key)!==previous){
          removeOverflow(reference);
          return;
        }
        try { sessionStorage.setItem(key,reference); }
        catch(error){removeOverflow(reference);throw error;}
      }
      removeOverflow(previous);
      failed.value=false;
    } catch { if(current===generation)failed.value=true; }
  }
  async function start(scope:string) {
    const prefix=authorRecoveryPrefix+encodeURIComponent(scope)+':';
    try {
      pending=Object.keys(sessionStorage).filter(k=>k.startsWith(prefix)).sort().reverse();
      available.value=pending.length>0;
      active=prefix+Date.now()+'-'+crypto.randomUUID();
      const input=capture();
      if(input!==null)await write(JSON.stringify(input));
    } catch { failed.value=true; }
  }
  async function restore() {
    const key=pending[0];
    if(!key)return;
    try {
      const raw=sessionStorage.getItem(key);
      if(!raw)throw new Error('Missing backup');
      if(capture()!==null && !await confirm(language.value==='en'
        ? 'Replace the current input with the backup?' : '現在の入力を自動保存した内容に置き換えますか？', undefined, 'restore'))return;
      const input=JSON.parse(await readInput(raw)) as T;
      if(key!==pending[0] || await apply(input)===false)return;
      const restored=capture();
      await write(restored===null?null:JSON.stringify(restored));
      if(!failed.value && key===pending[0])discard();
    } catch { failed.value=true; }
  }
  watch(()=>{ const input=capture(); return input===null?null:JSON.stringify(input); },raw=>{void write(raw);});
  function leave() { clearCurrent(); active=''; }
  return {available,failed,restore,discard,clearCurrent,start,leave};
}
