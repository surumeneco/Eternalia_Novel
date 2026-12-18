---
cat_version: '0.3'
kind: tce
id: eternalia.author.tag-catalog-scope.tce
status: confirmed
process: eternalia.author.tag-catalog-scope
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.tag-catalog-scope.pi"]
base_revision: bf787207e4c8ebc9a0c4dc9104954c94d1087981
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: シリーズ所属に対応するタグ取得と管理入口

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| scoped | 所属確定 | `入力.シリーズ != ""` | 1 | `出力.取得所属 = 入力.シリーズ; 出力.管理所属 = 入力.シリーズ; 出力.候補適合 = 真; 出力.旧共通要求 = 偽` | CM-12/ST-04/U23 |
| unresolved | 所属確定 | `入力.シリーズ == ""` | 1 | `出力.取得所属 = ""; 出力.管理所属 = ""; 出力.候補適合 = 真; 出力.旧共通要求 = 偽` | CM-12/ST-04/U23 |
