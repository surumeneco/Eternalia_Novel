---
kind: tce
id: eternalia.author.grid-information.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-information
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: f62558b2b8d46f1031d0655c4bb61c7cef725492
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-information.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 管理一覧の観測断面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| grid | 検証 | `入力.条件 == "管理一覧"` | 1 | `出力.カテゴリ件数 = 真; 出力.設定タグ検索 = 真; 出力.単語意味品詞 = 真; 出力.単語条件検索 = 真; 出力.書込みなし = 真` | 320 A09/A10/A13、100 LG-07/CM-12/PB-19 |
