type OriginLabel = {id:string; parentId:string; title:string; position?:number; definition?:string};

// Each optional lookup is scoped to one admitted language. Replacing a route or
// removing the last origin must also retire the previous request and its results.
function useWordLookup<T>(url: ComputedRef<string>) {
  const data=shallowRef<T>();
  const failed=ref(false);
  const retry=ref(0);
  watch([url,retry], async ([path],_,onCleanup) => {
    data.value=undefined;
    failed.value=false;
    if (!path) return;
    const controller=new AbortController();
    onCleanup(()=>controller.abort());
    try {
      const value=await $fetch<T>(path,{signal:controller.signal,retry:0});
      if (!controller.signal.aborted) data.value=value as T;
    } catch {
      if (!controller.signal.aborted) failed.value=true;
    }
  },{immediate:true});
  return { data, failed, reload:()=>{retry.value++;} };
}

export function useWordInput(context:ComputedRef<{seriesId:string;languageId:string}|null>,
  spelled:ComputedRef<boolean>, hasOrigins:ComputedRef<boolean>) {
  const path=computed(()=>{
    const value=context.value;
    return value ? '/api/admin/series/'+encodeURIComponent(value.seriesId)+'/languages/'+encodeURIComponent(value.languageId)+'/word-input/' : '';
  });
  const rules=useWordLookup<{characters:string}>(computed(()=>path.value && spelled.value ? path.value+'characters' : ''));
  const choices=useWordLookup<{origins:OriginLabel[]}>(computed(()=>path.value && hasOrigins.value ? path.value+'origins' : ''));
  return {
    characters:computed(()=>rules.data.value?.characters),
    origins:computed(()=>choices.data.value?.origins ?? []),
    rulesFailed:rules.failed, originsFailed:choices.failed,
    retryRules:rules.reload, retryOrigins:choices.reload,
  };
}
