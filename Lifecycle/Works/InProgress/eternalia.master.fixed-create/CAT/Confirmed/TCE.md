---
kind: tce
id: eternalia.master.fixed-create.tce
cat_version: '0.3'
status: confirmed
process: eternalia.master.fixed-create
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 1368670c4e29ed4fbfe6180409e2e4e493482914
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.master.fixed-create.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 固定された新規入力と追加

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| add | マスタ追加確認 | `入力.対象断面 == "タグと区分の追加"` | 1 | `出力.タグ固定追加 = 真; 出力.区分固定追加 = 真; 出力.単一入力欄 = 真; 出力.他行入力保持 = 真; 出力.追加対象のみ保存 = 真` | 320 A19/§4.4、220 §1.1、U02、A-MT05、CM-06/12 |
