---
cat_version: '0.3'
kind: tce
id: eternalia.dictionary.duplicate-meaning-handoff.tce
status: confirmed
process: eternalia.dictionary.duplicate-meaning-handoff
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/209
refs: ["eternalia.dictionary.duplicate-meaning-handoff.pi"]
base_revision: aafcfb5a9e8ac643eb8cf9052697b9bde462773e
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 意味列の全件追加・上限拒否

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| add | 引継ぎ列準備 | `入力.既存件数 + 入力.追加件数 <= 30 and 入力.追加件数 > 0` | 1 | `出力.受理 = 真; 出力.返却件数 = 入力.既存件数 + 入力.追加件数; 出力.入力不変 = 真; 出力.内容順序保持 = 真` | LG-08/11 |
| empty | 引継ぎ列準備 | `入力.追加件数 == 0` | 1 | `出力.受理 = 真; 出力.返却件数 = 入力.既存件数; 出力.入力不変 = 真; 出力.内容順序保持 = 真` | LG-08/11 |
| limit | 引継ぎ列準備 | `入力.既存件数 + 入力.追加件数 > 30` | 1 | `出力.受理 = 偽; 出力.返却件数 = 0; 出力.入力不変 = 真; 出力.内容順序保持 = 真` | LG-08/11 |
