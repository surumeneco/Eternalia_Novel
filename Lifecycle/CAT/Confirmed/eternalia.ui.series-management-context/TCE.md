---
cat_version: '0.3'
kind: tce
id: eternalia.ui.series-management-context.tce
status: confirmed
process: eternalia.ui.series-management-context
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.series-management-context.pi"]
base_revision: 78fa46f431dd3e9fc140dee3b134991fc49e272a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: eternalia.ui.series-management-context.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| series.open | 管理ページ表示 | `真` | 1 | `出力.主見出し = "対象シリーズ名"; 出力.祖先経路 = "正規階層"; 出力.現在地 = "対象名非リンク"; 出力.主操作 = "対象編集"` | CM-01、320 §2.4/A03、420 A-IA02/03・A-DS07 |
