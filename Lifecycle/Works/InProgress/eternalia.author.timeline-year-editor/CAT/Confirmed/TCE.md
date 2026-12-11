---
cat_version: '0.3'
kind: tce
id: eternalia.author.timeline-year-editor.tce
status: confirmed
process: eternalia.author.timeline-year-editor
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.timeline-year-editor.pi"]
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# TCE: 年数・所属・保存契約

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| create-period | 編集入力 | `入力.条件 == "区分新規0"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| create-event | 編集入力 | `入力.条件 == "出来事新規負年"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| edit-period | 編集入力 | `入力.条件 == "区分編集負年"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| edit-event | 編集入力 | `入力.条件 == "出来事編集0"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| unset | 編集入力 | `入力.条件 == "出来事未設定"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| unknown | 編集入力 | `入力.条件 == "区分相対年欠損"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| invalid | 編集入力 | `入力.条件 == "不正小数"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| unsafe | 編集入力 | `入力.条件 == "不正範囲"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| cancel | 編集入力 | `入力.条件 == "年数のみ未保存"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| create-root | 編集入力 | `入力.条件 == "初回基準作成"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
| edit-root | 編集入力 | `入力.条件 == "基準区分編集"` | 1 | `出力.年と所属表示 = 真; 出力.書込み契約 = 真; 出力.入力保護 = 真` | TL-01/02/03/05、E12/E13、A-ED04 |
