---
cat_version: '0.3'
kind: pi
id: eternalia.node.append-order.pi
status: confirmed
process: eternalia.node.append-order
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# PI: eternalia.node.append-order.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.node.create | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.既存最大 | 受信 | 整数[1..2147483646] | 必須 |
| 出力.追加順序 | 送信 | 整数[2..2147483647] | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| append | 受付 | 欠番末尾追加 |

## 制約
| 式 |
| --- |
