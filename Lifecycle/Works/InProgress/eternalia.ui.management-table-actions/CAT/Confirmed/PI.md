---
kind: pi
id: eternalia.ui.management-table-actions.pi
cat_version: '0.3'
status: confirmed
process: eternalia.ui.management-table-actions
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 3463789871854df513f128921822c221308f2f07
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# PI: 管理表と操作面の実ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{管理表} | 必須 |
| 出力.表の外観統一 | 送信 | 真偽 | 必須 |
| 出力.表内スクロールと操作 | 送信 | 真偽 | 必須 |
| 出力.追加操作面統一 | 送信 | 真偽 | 必須 |
| 出力.操作階層と状態 | 送信 | 真偽 | 必須 |
| 出力.対象と入力維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open | 受付 | 管理表閲覧 |

## 制約
| 式 |
| --- |
