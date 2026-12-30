/** A private projection is never enabled by an incoming request. */
export function useReaderScope(){
  const includePrivate=useState('reader-include-private',()=>false);
  const readerRoot=computed(()=>includePrivate.value?'/api/admin/reader':'/api/public');
  const denied=useState('reader-session-denied',()=>false);
  function checkReaderResponse(status:number){
    if(includePrivate.value && (status===401 || status===403))denied.value=true;
  }
  return {includePrivate,readerRoot,denied,checkReaderResponse};
}

/** Keep the endpoint in the cache key so leaving private scope can purge every reader payload. */
export function useReaderFetch<T>(view:string,url:()=>string){
  const {checkReaderResponse}=useReaderScope();
  return useFetch<T>(url,{
    key:computed(()=>'reader:'+view+':'+url()),
    onResponseError({response}){checkReaderResponse(response.status);},
  });
}
