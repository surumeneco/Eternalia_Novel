---
kind: pi
id: eternalia.author.selected-schedule-save.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.selected-schedule-save
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 6a6ae67b56ae088a35de88f6a4271ef959a7f06a
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 選択日時の一括保存の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{個別日時一括保存} | 必須 |
| 出力.一括入口 | 送信 | 真偽 | 必須 |
| 出力.対象確認 | 送信 | 真偽 | 必須 |
| 出力.取消保持 | 送信 | 真偽 | 必須 |
| 出力.個別日時保存 | 送信 | 真偽 | 必須 |
| 出力.対象外不変 | 送信 | 真偽 | 必須 |
| 出力.適用不可明示 | 送信 | 真偽 | 必須 |
| 出力.部分失敗 | 送信 | 真偽 | 必須 |
| 出力.読戻し不明 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 日時一括保存 |

## 制約
| 式 |
| --- |
