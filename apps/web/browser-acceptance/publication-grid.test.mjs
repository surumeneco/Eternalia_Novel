import test from 'node:test';
import assert from 'node:assert/strict';
import { observePublicationGrid } from './publication-grid-observer.mjs';

test('A16/PB09: publication table, fixed selection, partial results and safe retry', {timeout:180_000}, async () => {
  const observed = await observePublicationGrid();
  assert.equal(Object.keys(observed).length, 13);
  for (const [name, value] of Object.entries(observed)) assert.equal(value, true, name);
});
