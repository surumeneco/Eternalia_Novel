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
# TCE: 年表管理の観測断面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| home | 検証 | `入力.条件 == "年表管理"` | 1 | `出力.直接一覧入口 = 真; 出力.年代区分一覧 = 真; 出力.出来事一覧 = 真; 出力.一覧切替 = 真; 出力.書込みなし = 真` | 320 A15、230 §3.2、U20、TL-03/04/06 |
