---
cat_version: '0.3'
kind: tce
id: eternalia.ui.chapter-navigation-placement.tce
status: confirmed
process: eternalia.ui.chapter-navigation-placement
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.chapter-navigation-placement.pi"]
base_revision: 2b94d6f60dc97db6b378a24f5577d1d5ee1c3af9
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: eternalia.ui.chapter-navigation-placement.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| chapter.placement | 章境界配置確認 | `真` | 1 | `出力.境界リンク適正 = 真; 出力.前位置固定 = 真; 出力.目次位置固定 = 真; 出力.次位置固定 = 真` | 320 R09、420 A-RD08、400 R-10 |
