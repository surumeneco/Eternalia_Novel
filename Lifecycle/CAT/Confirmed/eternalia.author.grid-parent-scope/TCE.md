---
cat_version: '0.3'
kind: tce
id: eternalia.author.grid-parent-scope.tce
status: confirmed
process: eternalia.author.grid-parent-scope
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.grid-parent-scope.pi"]
base_revision: ca37e6a8bc9baf17bffa4cb756a03e5f1c51fa08
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 親の絞込と追加先

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| initial | 親を指定 | `入力.操作 == "章一覧を開く"` | 1 | `出力.表示行 = "系列内"; 出力.追加先 = "なし"` | 200 §6、230 §3、320 A05–A15・§5、420 A-GR01/03/04 |
| volume | 親を指定 | `入力.操作 == "編を指定"` | 1 | `出力.表示行 = "選択部"; 出力.追加先 = "部"` | 200 §6、230 §3、320 A05–A15・§5、420 A-GR01/03/04 |
| part | 親を指定 | `入力.操作 == "部を指定"` | 1 | `出力.表示行 = "選択部"; 出力.追加先 = "部"` | 200 §6、230 §3、320 A05–A15・§5、420 A-GR01/03/04 |
| language | 親を指定 | `入力.操作 == "言語を指定"` | 1 | `出力.表示行 = "選択言語"; 出力.追加先 = "言語"` | 200 §6、230 §3、320 A05–A15・§5、420 A-GR01/03/04 |
