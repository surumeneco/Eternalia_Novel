---
cat_version: '0.3'
kind: pi
id: eternalia.author.master-delete-target.pi
status: confirmed
process: eternalia.author.master-delete-target
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: ea09ce2cea2814c4c5b048d0652d2d57c3741bf2
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---

# PI: eternalia.author.master-delete-target.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.保存名 | 受信 | enum{削除対象区分} | 必須 |
| 入力.変更名 | 受信 | enum{未保存名称} | 必須 |
| 出力.確認表示 | 送信 | 真偽 | 必須 |
| 出力.確認対象名 | 送信 | 文字列 | 必須 |
| 出力.区分文言 | 送信 | 真偽 | 必須 |
| 出力.タグ文言 | 送信 | 真偽 | 必須 |
| 出力.入力名 | 送信 | 文字列 | 必須 |
| 出力.保存版不変 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| cancel | 受付 | 区分削除取消 |

## 制約
| 式 |
| --- |
