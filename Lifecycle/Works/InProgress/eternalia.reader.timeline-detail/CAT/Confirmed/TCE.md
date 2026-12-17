---
cat_version: '0.3'
kind: tce
id: eternalia.reader.timeline-detail.tce
status: confirmed
process: eternalia.reader.timeline-detail
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.reader.timeline-detail.pi"]
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# TCE: 公開年表の詳細と見つからない資料

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| period | 詳細表示 | `入力.条件 == "区分既知"` | 1 | `出力.区分内年 = ""; 出力.基準年 = "100"; 出力.区分リンク = 偽; 出力.出来事リンク数 = 3; 出力.不可視 = 偽; 出力.取得失敗 = 偽` | TL-01/02/03/05、R20/R21 |
| period-unknown | 詳細表示 | `入力.条件 == "基準不整合"` | 1 | `出力.区分内年 = ""; 出力.基準年 = ""; 出力.区分リンク = 偽; 出力.出来事リンク数 = 0; 出力.不可視 = 真; 出力.取得失敗 = 真` | TL-01/02/03/05、R20/R21 |
| event-negative | 詳細表示 | `入力.条件 == "出来事負年"` | 1 | `出力.区分内年 = "-5"; 出力.基準年 = "95"; 出力.区分リンク = 真; 出力.出来事リンク数 = 0; 出力.不可視 = 偽; 出力.取得失敗 = 偽` | TL-01/02/03/05、R20/R21 |
| event-zero | 詳細表示 | `入力.条件 == "出来事零年"` | 1 | `出力.区分内年 = "0"; 出力.基準年 = "0"; 出力.区分リンク = 真; 出力.出来事リンク数 = 0; 出力.不可視 = 偽; 出力.取得失敗 = 偽` | TL-01/02/03/05、R20/R21 |
| event-unplaced | 詳細表示 | `入力.条件 == "出来事年欠損"` | 1 | `出力.区分内年 = "未設定"; 出力.基準年 = "未設定"; 出力.区分リンク = 真; 出力.出来事リンク数 = 0; 出力.不可視 = 偽; 出力.取得失敗 = 偽` | TL-01/02/03/05、R20/R21 |
| wrong-route | 詳細表示 | `入力.条件 == "誤経路"` | 1 | `出力.区分内年 = ""; 出力.基準年 = ""; 出力.区分リンク = 偽; 出力.出来事リンク数 = 0; 出力.不可視 = 真; 出力.取得失敗 = 偽` | TL-01/02/03/05、R20/R21 |
| transport-error | 詳細表示 | `入力.条件 == "通信失敗"` | 1 | `出力.区分内年 = ""; 出力.基準年 = ""; 出力.区分リンク = 偽; 出力.出来事リンク数 = 0; 出力.不可視 = 真; 出力.取得失敗 = 真` | TL-01/02/03/05、R20/R21 |
