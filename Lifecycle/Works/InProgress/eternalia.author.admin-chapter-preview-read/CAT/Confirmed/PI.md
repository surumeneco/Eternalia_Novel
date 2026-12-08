---
kind: pi
id: eternalia.author.admin-chapter-preview-read.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-chapter-preview-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 67bb3e38624547627435aace0a38300a1a5e60a5
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 章プレビューの実HTTP・ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{章取得} | 必須 |
| 出力.取得範囲と項目の限定 | 送信 | 真偽 | 必須 |
| 出力.作者認可と不正scopeの境界 | 送信 | 真偽 | 必須 |
| 出力.保存済み本文とプレビューの維持 | 送信 | 真偽 | 必須 |
| 出力.公開稿非取得と永続データの維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 章取得 |

## 制約
| 式 |
| --- |
