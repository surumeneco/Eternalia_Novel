---
cat_version: '0.3'
kind: tce
id: eternalia.author.tip-create-relations.tce
status: confirmed
process: eternalia.author.tip-create-relations
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tip-create-relations.pi"]
base_revision: ae2a309848a4a080f8368f4fd9106e622b89c3e7
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 新規設定関連先操作

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| create | 作成操作 | `入力.条件 == "作成"` | 1 | `出力.候補適合 = 真; 出力.入力保持 = 真; 出力.書込み適合 = 真; 出力.離脱適合 = 真` | ST-05/E07/AC-67 |
| reject | 作成操作 | `入力.条件 == "作成拒否"` | 1 | `出力.候補適合 = 真; 出力.入力保持 = 真; 出力.書込み適合 = 真; 出力.離脱適合 = 真` | ST-05/E07/AC-67 |
| cancel | 作成操作 | `入力.条件 == "取消"` | 1 | `出力.候補適合 = 真; 出力.入力保持 = 真; 出力.書込み適合 = 真; 出力.離脱適合 = 真` | ST-05/E07/AC-67 |
