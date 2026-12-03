---
cat_version: '0.3'
kind: pi
id: eternalia.content.http-capacity.pi
status: confirmed
process: eternalia.content.http-capacity
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 3bcf068230c35021db70e9a8bb7966184f8c33cb
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# PI: 正当な最大本文保存

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author.chapter | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.保存保持 | 送信 | 真偽 | 必須 |
| 出力.公開稿維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| save | 受付 | 最大本文保存 |

## 制約
| 式 |
| --- |
