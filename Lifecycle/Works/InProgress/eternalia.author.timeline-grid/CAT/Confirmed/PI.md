---
cat_version: '0.3'
kind: pi
id: eternalia.author.timeline-grid.pi
status: confirmed
process: eternalia.author.timeline-grid
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 管理一覧の年表示と新規追加先

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{年代区分,全出来事,区分選択} | 必須 |
| 出力.年列数 | 送信 | 整数 | 必須 |
| 出力.一覧行数 | 送信 | 整数 | 必須 |
| 出力.追加先 | 送信 | enum{シリーズ,未指定,選択区分} | 必須 |
| 出力.未設定行あり | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| show | 受付 | 管理表示 |

## 制約
| 式 |
| --- |
