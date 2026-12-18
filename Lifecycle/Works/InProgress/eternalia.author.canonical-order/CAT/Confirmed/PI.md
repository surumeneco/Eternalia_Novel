---
kind: pi
id: eternalia.author.canonical-order.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.canonical-order
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 6a0af6ad5c7c8406ed01e974c7a81473ef3d9e45
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 正規並べ替えの観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{同親兄弟と他系列} | 必須 |
| 出力.正規入口 | 送信 | 真偽 | 必須 |
| 出力.固定所属種別 | 送信 | 真偽 | 必須 |
| 出力.全兄弟のみ | 送信 | 真偽 | 必須 |
| 出力.取消保持 | 送信 | 真偽 | 必須 |
| 出力.反映と再取得 | 送信 | 真偽 | 必須 |
| 出力.公開順のみ変更 | 送信 | 真偽 | 必須 |
| 出力.他親不変 | 送信 | 真偽 | 必須 |
| 出力.競合保持 | 送信 | 真偽 | 必須 |
| 出力.不正経路拒否 | 送信 | 真偽 | 必須 |
| 出力.単語手動順なし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| reorder | 受付 | 並べ替え |

## 制約
| 式 |
| --- |
