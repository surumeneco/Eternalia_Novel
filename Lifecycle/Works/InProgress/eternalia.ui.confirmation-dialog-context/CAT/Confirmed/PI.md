---
kind: pi
id: eternalia.ui.confirmation-dialog-context.pi
cat_version: '0.3'
status: confirmed
process: eternalia.ui.confirmation-dialog-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 3463789871854df513f128921822c221308f2f07
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 確認実画面の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{確認} | 必須 |
| 出力.安全初期フォーカス | 送信 | 真偽 | 必須 |
| 出力.取消復帰 | 送信 | 真偽 | 必須 |
| 出力.削除対象と確定動詞 | 送信 | 真偽 | 必須 |
| 出力.行破棄対象 | 送信 | 真偽 | 必須 |
| 出力.連続確認 | 送信 | 真偽 | 必須 |
| 出力.入力と永続状態維持 | 送信 | 真偽 | 必須 |
| 出力.狭幅到達性 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open | 受付 | 確認操作 |

## 制約
| 式 |
| --- |
