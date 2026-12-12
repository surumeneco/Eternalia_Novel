---
cat_version: '0.3'
kind: tce
id: eternalia.author.timeline-grid.tce
status: confirmed
process: eternalia.author.timeline-grid
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.timeline-grid.pi"]
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# TCE: 下書き年と対象範囲の表示

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| periods | 管理表示 | `入力.条件 == "年代区分"` | 1 | `出力.年列一致 = 真; 出力.所属と行一致 = 真; 出力.追加先一致 = 真; 出力.編集先一致 = 真` | TL-01/02/03/05、A15 |
| events | 管理表示 | `入力.条件 == "全出来事"` | 1 | `出力.年列一致 = 真; 出力.所属と行一致 = 真; 出力.追加先一致 = 真; 出力.編集先一致 = 真` | TL-01/02/03/05、A15 |
| filter | 管理表示 | `入力.条件 == "区分選択"` | 1 | `出力.年列一致 = 真; 出力.所属と行一致 = 真; 出力.追加先一致 = 真; 出力.編集先一致 = 真` | TL-01/02/03/05、A15 |
