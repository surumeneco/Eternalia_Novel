---
cat_version: '0.3'
kind: tce
id: eternalia.reader.timeline-keyboard.tce
status: confirmed
process: eternalia.reader.timeline-keyboard
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: d1c1ef95c76d1f023de13757d5d1fbfed5ec4aed
refs: ["eternalia.reader.timeline-keyboard.pi"]
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# TCE: eternalia.reader.timeline-keyboard.tce

網羅要求: closed

## 振る舞い

| ID | 起点 | 条件 | 結果 | 効果 |
| --- | --- | --- | --- | --- |
| focus.option | 焦点移動 | `入力.操作 == "候補移動"` | 1 | `出力.対象一致 = 真; 出力.基準維持 = 真; 出力.可視 = 真; 出力.焦点 = "基準入力"` |
| focus.link | 焦点移動 | `入力.操作 == "リンク移動"` | 1 | `出力.対象一致 = 真; 出力.基準維持 = 真; 出力.可視 = 真; 出力.焦点 = "リンク"` |
