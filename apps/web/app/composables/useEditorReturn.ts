// Only in-app origins are recorded. A direct URL has no authority to choose
// a return path or inject a redirect. Nothing is persisted in shared storage.
type Origin = {
  source:string;
  editor:string;
  fromGrid:boolean;
  caller?: { origin:Origin|null; scroll:number };
};
export function useEditorReturn() {
  const origin=useState<Origin|null>('editor-return',()=>null);
  const route=useRoute();
  function remember(editor:string) {
    origin.value={source:route.fullPath,editor,fromGrid:route.path.startsWith('/admin/')};
  }
  // The caller can itself have been opened from a filtered grid or a reader.
  // Keep its return route intact until the nested editor actually returns.
  function rememberFromEditor(editor:string) {
    origin.value={source:route.fullPath,editor,fromGrid:false,
      caller:{origin:current.value,scroll:window.scrollY}};
  }
  function resumeCaller() {
    const entry=origin.value;
    if(entry?.source!==route.fullPath || !entry.caller)return null;
    origin.value=entry.caller.origin;
    return entry.caller.scroll;
  }
  function advance(from:string,to:string) {
    if(origin.value?.editor===from)origin.value={...origin.value,editor:to};
  }
  const current=computed(()=>origin.value?.editor===route.path || origin.value?.editor===route.fullPath ? origin.value : null);
  return {remember,rememberFromEditor,resumeCaller,advance,current};
}
