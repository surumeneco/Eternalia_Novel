import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeEditorPublicationStatus } from './editor-publication-status-observer.mjs';
test('A-PB07: individual and batch publication status use the same authoritative state', {timeout:90_000},async()=>{
 const observations=await observeEditorPublicationStatus();
 assert.ok(Object.values(observations).every(Boolean),JSON.stringify(observations));
});
