---
kind: tce
id: eternalia.author.batch-publication-language.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.batch-publication-language
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: d2c425b9dc25d2098f4d794f65b66036780b1e6a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.batch-publication-language.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 混在一括公開操作の表示・確認・結果

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| mixed | 一括公開操作 | `入力.対象集合 == "初回公開と公開中と非公開単語"` | 1 | `出力.単一操作表示 = 真; 出力.混在操作表示 = 真; 出力.対象別確認 = 真; 出力.取消無変更 = 真; 出力.対象別結果 = 真; 出力.操作契約維持 = 真` | 320 §4.3/5、U26、PB-05/10/12/16/18、A-PB07、R-07 |
