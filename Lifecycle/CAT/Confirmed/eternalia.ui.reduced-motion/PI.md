---
cat_version: '0.3'
kind: pi
id: eternalia.ui.reduced-motion.pi
status: confirmed
process: eternalia.ui.reduced-motion
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: d60610947caa9368bf14eeda74483dd04bbc9f6f
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# PI: eternalia.ui.reduced-motion.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.方式 | 送信 | 列挙{即時, 滑らか} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| reduced-motion | 受付 | スクロール方式確認 |

## 制約
| 式 |
| --- |
