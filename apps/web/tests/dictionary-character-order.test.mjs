// Supplemental regression for LG-07/G08. The formal CAT Work covers the
// registered-glyph rank relation; this tests full spelling composition.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareDictionaryWordSpelling, createDictionarySpellingComparator, dictionaryCharacters } from '../app/utils/dictionary-order.ts';
const word = (title, id = title) => ({ id, content: { title }, order: 99 });
const glyphs = (...list) => list.map(glyph => ({ glyph }));
const sort = (list, alphabet) => list.map(title => word(title)).sort(createDictionarySpellingComparator(alphabet)).map(n => n.content.title);

test('LG-07 uses every registered character rank, not Unicode or creation order', () => {
  const alphabet = Array.from({ length: 120 }, (_, rank) => ({ glyph: String.fromCodePoint(0xe077 - rank) }));
  const compare = createDictionarySpellingComparator(alphabet);
  for (let i = 0; i < alphabet.length; i++) for (let j = 0; j < alphabet.length; j++) {
    assert.equal(Math.sign(compare(word(alphabet[i].glyph), word(alphabet[j].glyph))), Math.sign(i - j));
  }
});

test('LG-07 compares later glyphs and prefixes; treats multicodepoint glyphs as a single rank', () => {
  assert.deepEqual(sort(['q', 'c', 'a', 'za', 'zz', 'ch', 'z'], glyphs('z','ch','a','c')),
    ['z','zz','za','ch','a','c','q']);
  assert.deepEqual(sort(['c','ch','cha','chch','a','ac'], glyphs('ch','a','c')),
    ['ch','chch','cha','a','ac','c']);
  assert.deepEqual(sort(['🌿b','b','🌿','🍂'],glyphs('🌿','b')),['🌿','🌿b','b','🍂']);
});

test('unregistered glyphs are retained, fallback order is deterministic, and ties use stable IDs', () => {
  assert.deepEqual(sort(['x','z','a','z🍂','z🌿','zq'], glyphs('z','a','z')),['z','zq','z🌿','z🍂','a','x']);
  const raw = JSON.stringify([{id:'z',glyph:'z'}, {id:'a',glyph:'a'}]);
  assert.deepEqual(dictionaryCharacters(raw).map(x=>x.glyph),['z','a']);
  assert.deepEqual(dictionaryCharacters('invalid'),[]);
  assert.deepEqual(sort(['zeta','beta','alpha'],[]),['alpha','beta','zeta']);
  assert.ok(compareDictionaryWordSpelling(word('same','a'),word('same','z'),glyphs('s','a','m','e'))<0);
});
