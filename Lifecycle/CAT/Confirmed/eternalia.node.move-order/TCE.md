---
cat_version: '0.3'
kind: tce
id: eternalia.node.move-order.tce
status: confirmed
process: eternalia.node.move-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.node.move-order.pi"]
base_revision: af61f95c140c3e987f04c3bc074086a02ff8a1d0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# TCE: 公開稿を変えず下書きだけ末尾移動

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| move.occupied | 設定所属移動 | `真` | 1 | `状態.下書き順序 = 状態.移動先最大 + 1; 出力.成功 = 真` | A-BE08 / AC-46 |

公開順序は非代入Frameで保持する。公開所属は旧公開先を維持し、実データで別に観測する。移動先最大は対象を除くので不変。既存全項目・公開稿の保持は実データの回帰で別に観測する。
