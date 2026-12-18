// Keep stored IDs in the model. A position lets the author identify which
// selection a remove button affects even if the catalog is unavailable.
export function unresolvedTagLabel(index: number, language: string, loading: boolean, failed: boolean): string {
  const order = index + 1;
  if (language === 'en') {
    if (loading) return `Loading tag (${order})`;
    return failed ? `Tag name unavailable (${order})` : `Unregistered tag (${order})`;
  }
  if (loading) return `読込中のタグ（${order}）`;
  return failed ? `名前を取得できないタグ（${order}）` : `未登録のタグ（${order}）`;
}
