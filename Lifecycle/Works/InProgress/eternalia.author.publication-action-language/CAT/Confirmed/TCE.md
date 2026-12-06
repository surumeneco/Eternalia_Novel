---
kind: tce
id: eternalia.author.publication-action-language.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-action-language
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 3d852fa805ae97ea9bb81f5e6c4dacedaa8dd332
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.publication-action-language.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 個別公開操作の意味に即した表示

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| private | 公開操作表示 | `入力.単語 == 真 and 入力.公開設定 == 偽` | 1 | `出力.操作語 = "非公開のまま反映する"` | PB-16/18、320 §4.3 |
| apply | 公開操作表示 | `入力.公開設定 == 真 and 入力.公開版 == 真` | 1 | `出力.操作語 = "公開に反映する"` | U26、320 §4.3 |
| publish | 公開操作表示 | `(入力.単語 == 偽 and 入力.公開設定 == 偽) or (入力.公開設定 == 真 and 入力.公開版 == 偽)` | 1 | `出力.操作語 = "公開する"` | U26、PB-18、320 §4.3 |
