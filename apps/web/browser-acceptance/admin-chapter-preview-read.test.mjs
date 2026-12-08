import test from 'node:test';
import assert from 'node:assert/strict';
import { observeAdminChapterPreviewRead } from './admin-chapter-preview-read-observer.mjs';
test('A-BE01: scoped chapter preview preserves saved draft and read boundary',{timeout:120000},async()=>{const observed=await observeAdminChapterPreviewRead();assert.ok(Object.values(observed).every(Boolean),JSON.stringify(observed))});
