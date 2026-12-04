type DictionaryWord = { id: string; content: { title: string } };
type Glyph = { glyph: string };

/** Read only the glyph list from the owning language's selected version. */
export function dictionaryCharacters(raw: string | undefined): Glyph[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is Glyph =>
      !!item && typeof item === 'object' && typeof item.glyph === 'string' && item.glyph.length > 0) : [];
  } catch { return []; }
}

/**
 * Lexicographic order in the author's language alphabet. Longer registered
 * glyphs win prefix ambiguity; identical glyphs use their first master position.
 * Unregistered glyphs are retained (phonotactic warnings are not rejection),
 * follow registered glyphs, and are ordered deterministically by codepoint.
 * With no alphabet use the existing Japanese collation fallback.
 * The comparator is scoped to one language/version; word and POS ranks do not
 * participate. Cache token keys for the duration of a list sort.
 */
export function createDictionarySpellingComparator(characters: readonly Glyph[] = []) {
  const seen = new Set<string>();
  const registered = characters.flatMap((entry, rank) => {
    if (!entry.glyph || seen.has(entry.glyph)) return [];
    seen.add(entry.glyph);
    return [{ glyph: entry.glyph, rank }];
  }).sort((a, b) => b.glyph.length - a.glyph.length || a.rank - b.rank);
  const keys = new Map<string, number[]>();
  function key(spelling: string): number[] {
    const cached = keys.get(spelling);
    if (cached) return cached;
    const ranks: number[] = [];
    for (let offset = 0; offset < spelling.length;) {
      const found = registered.find(entry => spelling.startsWith(entry.glyph, offset));
      if (found) {
        ranks.push(found.rank);
        offset += found.glyph.length;
      } else {
        const codepoint = spelling.codePointAt(offset)!;
        ranks.push(characters.length + codepoint);
        offset += codepoint > 0xffff ? 2 : 1;
      }
    }
    keys.set(spelling, ranks);
    return ranks;
  }
  return (left: DictionaryWord, right: DictionaryWord): number => {
    if (registered.length) {
      const a = key(left.content.title), b = key(right.content.title);
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        if (a[i] !== b[i]) return a[i]! - b[i]!;
      }
      if (a.length !== b.length) return a.length - b.length;
    } else {
      const order = left.content.title.localeCompare(right.content.title, 'ja');
      if (order !== 0) return order;
    }
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  };
}

/** Compare two words; use the factory above when sorting a whole list. */
export function compareDictionaryWordSpelling(
  left: DictionaryWord, right: DictionaryWord, characters: readonly Glyph[] = [],
): number {
  return createDictionarySpellingComparator(characters)(left, right);
}
