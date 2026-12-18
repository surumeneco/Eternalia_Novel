---
kind: pi
id: eternalia.author.canonical-editor-navigation.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.canonical-editor-navigation
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: f8a2b409d0d5a1e11c5d47327b0035c267d8b1ff
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 認可済み正規編集画面の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{全種別作成編集} | 必須 |
| 出力.主見出し | 送信 | 真偽 | 必須 |
| 出力.正規現在地 | 送信 | 真偽 | 必須 |
| 出力.所属復帰 | 送信 | 真偽 | 必須 |
| 出力.旧管理操作なし | 送信 | 真偽 | 必須 |
| 出力.書込なし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open | 受付 | 表示 |

## 制約
| 式 |
| --- |
