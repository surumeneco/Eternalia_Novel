---
kind: pi
id: eternalia.author.chapter-preview.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.chapter-preview
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: fa4d70b3a2cbe7a1a2a46a9eff2d06be368cae1e
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 章プレビューの観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{編集往復と直接訪問} | 必須 |
| 出力.独立経路 | 送信 | 真偽 | 必須 |
| 出力.未保存元明示 | 送信 | 真偽 | 必須 |
| 出力.未保存本文 | 送信 | 真偽 | 必須 |
| 出力.編集復帰 | 送信 | 真偽 | 必須 |
| 出力.直接保存元明示 | 送信 | 真偽 | 必須 |
| 出力.直接保存本文 | 送信 | 真偽 | 必須 |
| 出力.プレビュー書込なし | 送信 | 真偽 | 必須 |
| 出力.重複なし | 送信 | 真偽 | 必須 |
| 出力.他系列遮断 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| preview | 受付 | 確認 |

## 制約
| 式 |
| --- |
