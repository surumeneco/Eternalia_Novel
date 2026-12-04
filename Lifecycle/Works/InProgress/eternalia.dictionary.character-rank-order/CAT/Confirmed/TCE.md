---
cat_version: '0.3'
kind: tce
id: eternalia.dictionary.character-rank-order.tce
status: confirmed
process: eternalia.dictionary.character-rank-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.dictionary.character-rank-order.pi"]
base_revision: e071085115f0f9ecbe5d05e2530095440558637a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: eternalia.dictionary.character-rank-order.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| left | 文字比較 | `入力.左文字順位 < 入力.右文字順位` | 1 | `出力.文字順 = "左前"` | LG-07/G08 |
| equal | 文字比較 | `入力.左文字順位 == 入力.右文字順位` | 1 | `出力.文字順 = "同順位"` | LG-07/G08 |
| right | 文字比較 | `入力.左文字順位 > 入力.右文字順位` | 1 | `出力.文字順 = "右前"` | LG-07/G08 |
