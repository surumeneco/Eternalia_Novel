---
kind: tce
id: eternalia.author.grid-scroll.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-scroll
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 9283f520169e2e6951f5c918462fc813aa415acc
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-scroll.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 管理一覧の狭幅キーボード操作観測

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| scroll | 検証 | `入力.条件 == "狭幅表操作"` | 1 | `出力.表内横移動 = 真; 出力.領域フォーカス = 真; 出力.領域名 = 真; 出力.編集到達 = 真; 出力.ページ横はみ出しなし = 真` | 320 Table/Toolbar、220、A-GR07 |
