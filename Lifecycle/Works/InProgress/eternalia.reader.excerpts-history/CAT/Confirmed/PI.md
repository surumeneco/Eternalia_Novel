---
kind: pi
id: eternalia.reader.excerpts-history.pi
cat_version: '0.3'
status: confirmed
process: eternalia.reader.excerpts-history
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 4e5a0bfcfc1cc54843af6f4496e8b7365b2d4846
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 公開一覧と検索操作の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{抜粋と検索復帰} | 必須 |
| 出力.ホーム抜粋 | 送信 | 真偽 | 必須 |
| 出力.シリーズ一覧抜粋 | 送信 | 真偽 | 必須 |
| 出力.領域一覧抜粋 | 送信 | 真偽 | 必須 |
| 出力.検索抜粋 | 送信 | 真偽 | 必須 |
| 出力.検索条件復帰 | 送信 | 真偽 | 必須 |
| 出力.条件解除 | 送信 | 真偽 | 必須 |
| 出力.公開境界保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 公開一覧検索確認 |

## 制約
| 式 |
| --- |
