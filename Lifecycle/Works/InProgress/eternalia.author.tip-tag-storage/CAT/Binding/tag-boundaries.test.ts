import { describe, expect, it } from 'vitest';
import { observeWrite } from '../Generated/tag-write-driver';

describe('CM-12', () => {
  for (const operation of ['create', 'edit'] as const) {
    for (const count of [0, 29, 30, 31, 256, 257, 1024]) {
      it(operation + ' ' + count, () => {
        expect(observeWrite(operation, '有効', count)).toEqual({ '出力.結果': '保存', '出力.保存内容': '入力順' });
        if (count === 31 || count === 257) {
          for (const kind of ['重複', '形式不正']) {
            expect(observeWrite(operation, kind, count)).toEqual({
              '出力.結果': 'bad-request', '出力.保存内容': operation === 'create' ? '未作成' : '変更前',
            });
          }
        }
      });
    }
  }
});
