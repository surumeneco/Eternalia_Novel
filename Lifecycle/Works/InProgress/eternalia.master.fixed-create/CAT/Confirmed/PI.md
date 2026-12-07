---
kind: pi
id: eternalia.master.fixed-create.pi
cat_version: '0.3'
status: confirmed
process: eternalia.master.fixed-create
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 1368670c4e29ed4fbfe6180409e2e4e493482914
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: マスタの追加操作観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{タグと区分の追加} | 必須 |
| 出力.タグ固定追加 | 送信 | 真偽 | 必須 |
| 出力.区分固定追加 | 送信 | 真偽 | 必須 |
| 出力.単一入力欄 | 送信 | 真偽 | 必須 |
| 出力.他行入力保持 | 送信 | 真偽 | 必須 |
| 出力.追加対象のみ保存 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | マスタ追加確認 |

## 制約
| 式 |
| --- |
