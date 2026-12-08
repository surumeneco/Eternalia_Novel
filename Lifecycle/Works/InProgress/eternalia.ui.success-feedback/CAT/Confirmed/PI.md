---
kind: pi
id: eternalia.ui.success-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.ui.success-feedback
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 1b478d47b6fd287133205dc35ba7e489848da999
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 操作結果の実ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{作者操作結果} | 必須 |
| 出力.成功通知の共通外観 | 送信 | 真偽 | 必須 |
| 出力.成功内容の実操作一致 | 送信 | 真偽 | 必須 |
| 出力.未確認と成功の分離 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 作者操作結果 |

## 制約
| 式 |
| --- |
