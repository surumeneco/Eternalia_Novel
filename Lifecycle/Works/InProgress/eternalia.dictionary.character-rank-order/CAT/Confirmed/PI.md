---
cat_version: '0.3'
kind: pi
id: eternalia.dictionary.character-rank-order.pi
status: confirmed
process: eternalia.dictionary.character-rank-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: e071085115f0f9ecbe5d05e2530095440558637a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: eternalia.dictionary.character-rank-order.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.dictionary.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.左文字順位 | 受信 | integer[0..119] | 必須 |
| 入力.右文字順位 | 受信 | integer[0..119] | 必須 |
| 出力.文字順 | 送信 | enum{左前,同順位,右前} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| compare | 受付 | 文字比較 |

## 制約
| 式 |
| --- |
