---
kind: tce
id: eternalia.author.selected-schedule-save.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.selected-schedule-save
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 6a6ae67b56ae088a35de88f6a4271ef959a7f06a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.selected-schedule-save.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 選択行の日時保存契約

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| dates | 日時一括保存 | `入力.対象断面 == "個別日時一括保存"` | 1 | `出力.一括入口 = 真; 出力.対象確認 = 真; 出力.取消保持 = 真; 出力.個別日時保存 = 真; 出力.対象外不変 = 真; 出力.適用不可明示 = 真; 出力.部分失敗 = 真; 出力.読戻し不明 = 真` | PB-06/A-PB04、320 §4.3、AC-94/R-07 |
