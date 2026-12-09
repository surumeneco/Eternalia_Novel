---
kind: pi
id: eternalia.author.mutation-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.mutation-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: cd8a34c0ec1a4d3a779f265b2cf945701f867442
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: メモ保存と再取得の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{保存と再取得} | 必須 |
| 出力.新規保存反映 | 送信 | 真偽 | 必須 |
| 出力.更新保存反映 | 送信 | 真偽 | 必須 |
| 出力.次回保存改訂 | 送信 | 真偽 | 必須 |
| 出力.再取得失敗保持 | 送信 | 真偽 | 必須 |
| 出力.結果未確認分離 | 送信 | 真偽 | 必須 |
| 出力.競合入力保持 | 送信 | 真偽 | 必須 |
| 出力.保存境界保持 | 送信 | 真偽 | 必須 |
| 出力.メモタグ検索失敗表示 | 送信 | 真偽 | 必須 |
| 出力.タグ再試行と編集入力保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | メモ保存状態確認 |

## 制約
| 式 |
| --- |
