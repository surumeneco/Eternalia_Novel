---
kind: pi
id: eternalia.author.catalog-ui-cutover.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.catalog-ui-cutover
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: c5f32877cbcf16e07487ed1861fa7d7568243f9d
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: シリーズ管理経路の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{系列別切替} | 必須 |
| 出力.旧経路廃止 | 送信 | 真偽 | 必須 |
| 出力.正規入口 | 送信 | 真偽 | 必須 |
| 出力.系列別管理 | 送信 | 真偽 | 必須 |
| 出力.匿名保護 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 管理経路確認 |

## 制約
| 式 |
| --- |
