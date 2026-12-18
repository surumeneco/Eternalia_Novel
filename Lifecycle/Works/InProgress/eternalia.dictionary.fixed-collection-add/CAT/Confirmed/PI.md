---
kind: pi
id: eternalia.dictionary.fixed-collection-add.pi
cat_version: '0.3'
status: confirmed
process: eternalia.dictionary.fixed-collection-add
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 86089ff76b033f12ac3b5315e44861daee2917c1
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# PI: 辞書編集の追加操作観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{辞書編集の四集合} | 必須 |
| 出力.文字追加 | 送信 | 真偽 | 必須 |
| 出力.品詞追加 | 送信 | 真偽 | 必須 |
| 出力.意味追加 | 送信 | 真偽 | 必須 |
| 出力.語源追加 | 送信 | 真偽 | 必須 |
| 出力.既存入力保持 | 送信 | 真偽 | 必須 |
| 出力.空集合の単一入口 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 追加操作確認 |

## 制約
| 式 |
| --- |
