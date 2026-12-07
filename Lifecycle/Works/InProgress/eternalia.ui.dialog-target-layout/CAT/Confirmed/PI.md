---
kind: pi
id: eternalia.ui.dialog-target-layout.pi
cat_version: '0.3'
status: confirmed
process: eternalia.ui.dialog-target-layout
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: bd6650a4ac142cef8f0345939e609fbe397bd2af
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 多件確認の実ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{多件確認} | 必須 |
| 出力.件数と操作の可視性 | 送信 | 真偽 | 必須 |
| 出力.一覧の独立スクロール | 送信 | 真偽 | 必須 |
| 出力.取消時選択と状態保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open | 受付 | 多件確認 |

## 制約
| 式 |
| --- |
