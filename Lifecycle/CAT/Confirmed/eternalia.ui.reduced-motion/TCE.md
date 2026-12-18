---
cat_version: '0.3'
kind: tce
id: eternalia.ui.reduced-motion.tce
status: confirmed
process: eternalia.ui.reduced-motion
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.reduced-motion.pi"]
base_revision: d60610947caa9368bf14eeda74483dd04bbc9f6f
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# TCE: eternalia.ui.reduced-motion.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| motion.reduce | スクロール方式確認 | `真` | 1 | `出力.方式 = "即時"` | 420 A-DS12 |
