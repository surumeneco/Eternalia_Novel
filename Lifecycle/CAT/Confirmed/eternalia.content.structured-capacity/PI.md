---
cat_version: '0.3'
kind: pi
id: eternalia.content.structured-capacity.pi
status: confirmed
process: eternalia.content.structured-capacity
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# PI: 型別最大入力の作成・編集

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author.content | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.種類 | 受信 | enum{characters,wordClasses,meanings,presets} | 必須 |
| 出力.作成保持 | 送信 | 真偽 | 必須 |
| 出力.編集保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| save | 受付 | 最大入力登録 |

## 制約
| 式 |
| --- |
