---
cat_version: '0.3'
kind: tce
id: eternalia.reader.timeline-comparison.tce
status: draft
process: eternalia.reader.timeline-comparison
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/ad7b5a355a7582bfdd490182114ff23cce581606/Lifecycle/Works/InProgress/eternalia.public.timeline-comparison-empty/CAT/Confirmed/Process.md
refs: ["eternalia.reader.timeline-comparison.pi"]
base_revision: ad7b5a355a7582bfdd490182114ff23cce581606
semantic_contract: markdown-v2
language: ja
---
# TCE: 選択範囲の共通年比較・状態表示

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| all | 年表比較 | `入力.条件 == "全区分"` | 1 | `出力.列数 = 4; 出力.行数 = 4; 出力.換算済件数 = 6; 出力.未換算件数 = 1; 出力.選択要求 = 偽; 出力.公開区分なし = 偽; 出力.出来事なし = 偽; 出力.取得失敗 = 偽; 出力.配置一致 = 真` | TL-03/04/05 |
| pair | 年表比較 | `入力.条件 == "二つ"` | 1 | `出力.列数 = 2; 出力.行数 = 3; 出力.換算済件数 = 4; 出力.未換算件数 = 0; 出力.選択要求 = 偽; 出力.公開区分なし = 偽; 出力.出来事なし = 偽; 出力.取得失敗 = 偽; 出力.配置一致 = 真` | TL-03/04/05 |
| single | 年表比較 | `入力.条件 == "単一区分"` | 1 | `出力.列数 = 1; 出力.行数 = 2; 出力.換算済件数 = 2; 出力.未換算件数 = 0; 出力.選択要求 = 偽; 出力.公開区分なし = 偽; 出力.出来事なし = 偽; 出力.取得失敗 = 偽; 出力.配置一致 = 真` | TL-03/04/05 |
| none | 年表比較 | `入力.条件 == "選択なし"` | 1 | `出力.列数 = 0; 出力.行数 = 0; 出力.換算済件数 = 0; 出力.未換算件数 = 0; 出力.選択要求 = 真; 出力.公開区分なし = 偽; 出力.出来事なし = 偽; 出力.取得失敗 = 偽; 出力.配置一致 = 真` | TL-03/04/05 |
| no-period | 年表比較 | `入力.条件 == "公開区分なし"` | 1 | `出力.列数 = 0; 出力.行数 = 0; 出力.換算済件数 = 0; 出力.未換算件数 = 0; 出力.選択要求 = 偽; 出力.公開区分なし = 真; 出力.出来事なし = 偽; 出力.取得失敗 = 偽; 出力.配置一致 = 真` | TL-03/04/05 |
| no-event | 年表比較 | `入力.条件 == "出来事なし"` | 1 | `出力.列数 = 0; 出力.行数 = 0; 出力.換算済件数 = 0; 出力.未換算件数 = 0; 出力.選択要求 = 偽; 出力.公開区分なし = 偽; 出力.出来事なし = 真; 出力.取得失敗 = 偽; 出力.配置一致 = 真` | TL-03/04/05、320 R19、eternalia.public.timeline-comparison-empty |
| error | 年表比較 | `入力.条件 == "取得失敗"` | 1 | `出力.列数 = 0; 出力.行数 = 0; 出力.換算済件数 = 0; 出力.未換算件数 = 0; 出力.選択要求 = 偽; 出力.公開区分なし = 偽; 出力.出来事なし = 偽; 出力.取得失敗 = 真; 出力.配置一致 = 真` | TL-03/04/05 |
