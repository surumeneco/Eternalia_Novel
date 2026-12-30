// Only in-app origins are recorded. A direct URL has no authority to choose
// a return path or inject a redirect. Nothing is persisted in shared storage.
type Origin = { source:string; editor:string; fromGrid:boolean };
export function useEditorReturn() {
  const origin=useState<Origin|null>('editor-return',()=>null);
  const route=useRoute();
  function remember(editor:string) {
    origin.value={source:route.fullPath,editor,fromGrid:route.path.startsWith('/admin/')};
  }
  function advance(from:string,to:string) {
    if(origin.value?.editor===from)origin.value={...origin.value,editor:to};
  }
  const current=computed(()=>origin.value?.editor===route.path?origin.value:null);
  return {remember,advance,current};
}
