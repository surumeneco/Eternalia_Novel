---
cat_version: '0.3'
kind: tce
id: eternalia.ui.reading-page-controls.tce
status: confirmed
process: eternalia.ui.reading-page-controls
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.reading-page-controls.pi"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: eternalia.ui.reading-page-controls.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| reading.page.roundtrip | 本文ページ往復 | `真` | 1 | `出力.初期上側 = 1; 出力.初期下側 = 1; 出力.上側総数 = 入力.総ページ数; 出力.下側総数 = 入力.総ページ数; 出力.次移動上側 = 2; 出力.次移動下側 = 2; 出力.次移動本文 = 2; 出力.上側復帰可視 = 真; 出力.前移動上側 = 1; 出力.前移動下側 = 1; 出力.前移動本文 = 1` | 100 UX-05、420 U11、400 AC-33 |
