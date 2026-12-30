/** A private projection is never enabled by an incoming request. */
export function useReaderScope(){
  const includePrivate=useState('reader-include-private',()=>false);
  const readerRoot=computed(()=>includePrivate.value?'/api/admin/reader':'/api/public');
  return {includePrivate,readerRoot};
}
