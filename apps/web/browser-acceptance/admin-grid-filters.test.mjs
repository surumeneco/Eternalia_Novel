import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeGridFilters } from './admin-grid-filters-observer.mjs';
test('CM-14: management search and JST date ranges',{timeout:360000},async()=>{assert.deepEqual(await observeGridFilters(),{"出力.名称検索画面数": 12, "出力.解除画面数": 12, "出力.日時種類数": 4, "出力.作成時刻維持": true, "出力.旧記録と投影": true, "出力.片側範囲": true, "出力.条件併用": true, "出力.逆転範囲": true, "出力.作者境界とデータ保持": true});});
