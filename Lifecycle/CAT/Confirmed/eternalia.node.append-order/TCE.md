---
cat_version: '0.3'
kind: tce
id: eternalia.node.append-order.tce
status: confirmed
process: eternalia.node.append-order
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.node.append-order.pi"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# TCE: eternalia.node.append-order.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| append.gap | 欠番末尾追加 | `真` | 1 | `出力.追加順序 = 入力.既存最大 + 1` | 420 A-BE08 |
