---
kind: tce
id: eternalia.author.timeline-home.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.timeline-home
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.timeline-home.pi"]
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# TCE: 年表管理の入口と一覧の切替

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| periods | 管理一覧移動 | `入力.操作 == "年表を開く"` | 1 | `出力.一覧 = "年代区分"; 出力.追加先 = "シリーズ"` | 320 A15、230 §3.2、U20、TL-03/04/06 |
| events | 管理一覧移動 | `入力.操作 == "出来事に切替"` | 1 | `出力.一覧 = "出来事"; 出力.追加先 = "なし"` | 320 A15、230 §3.2、U20、TL-03/04/06 |
| filter | 管理一覧移動 | `入力.操作 == "区分で絞込"` | 1 | `出力.一覧 = "出来事"; 出力.追加先 = "指定区分"` | 320 A15、230 §3.2、U20、TL-03/04/06 |
