type OrderedRow = { id:string; parentId:string|null; order:number };
type NamedRow = Pick<OrderedRow,'id'|'parentId'> & {draft:{title:string}};

// Compare the first distinct ancestor. Equal ordinals in different groups
// must never interleave children. A local reorder only ranks one sibling set.
export function groupOrder<T extends OrderedRow>(rows:readonly T[], byId:ReadonlyMap<string,T>, draft:readonly string[]=[]):T[] {
  const rank = new Map(draft.map((id,i)=>[id,i]));
  const paths = new Map<string,T[]>();
  for (const row of rows) {
    const path:T[] = [];
    let current:T|undefined=row;
    while(current && !path.includes(current)) {
      path.unshift(current);
      current=current.parentId ? byId.get(current.parentId) : undefined;
    }
    paths.set(row.id,path);
  }
  return [...rows].sort((a,b)=>{
    const left=paths.get(a.id)!, right=paths.get(b.id)!;
    for (let i=0;i<Math.min(left.length,right.length);i++) {
      const x=left[i]!, y=right[i]!;
      if (x.id===y.id) continue;
      if (rank.has(x.id) && rank.has(y.id)) return rank.get(x.id)! - rank.get(y.id)!;
      return x.order-y.order || x.id.localeCompare(y.id);
    }
    return left.length-right.length;
  });
}

export function sameSiblings(left:readonly NamedRow[], right:readonly NamedRow[]):boolean {
  return left.length===right.length && left.every((row,i)=>row.id===right[i]?.id &&
    row.parentId===right[i]?.parentId && row.draft.title===right[i]?.draft.title);
}

export function adjacentMove(ids:readonly string[], id:string, delta:-1|1):string[]|null {
  const source=ids.indexOf(id), target=source+delta;
  if(source<0 || target<0 || target>=ids.length) return null;
  const next=[...ids];
  [next[source],next[target]]=[next[target]!,id];
  return next;
}
