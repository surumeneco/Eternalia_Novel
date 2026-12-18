import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeCharacterFollowingEditor } from './character-following-editor-observer.mjs';

test('A-LC02/03: character relation editor bounds controls and preserves saved links', {timeout:120000}, async()=>{
  const result=await observeCharacterFollowingEditor();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
