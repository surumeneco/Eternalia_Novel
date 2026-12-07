---
kind: pi
id: eternalia.author.order-editor-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.order-editor-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: cae2d45e4c409a2daae9378ce8ec7dbc4078bdb9
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 管理編集結果の実画面観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{管理編集結果} | 必須 |
| 出力.通常編集の内部改訂非表示 | 送信 | 真偽 | 必須 |
| 出力.認証不可の操作案内 | 送信 | 真偽 | 必須 |
| 出力.並べ替え結果未確認 | 送信 | 真偽 | 必須 |
| 出力.並べ替え拒否 | 送信 | 真偽 | 必須 |
| 出力.競合入力保持 | 送信 | 真偽 | 必須 |
| 出力.再取得と再操作 | 送信 | 真偽 | 必須 |
| 出力.対象外不変 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 管理編集結果確認 |

## 制約
| 式 |
| --- |
