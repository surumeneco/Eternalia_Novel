---
kind: tce
id: eternalia.public.dictionary-filter-history.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.dictionary-filter-history
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
base_revision: 486b779f8fee8ef767abf00cbcd628d66329fee8
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.dictionary-filter-history.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 言語内検索の復帰

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| history | 辞書検索観測 | `入力.断面 == "言語内検索復帰"` | 1 | `出力.条件URL保持 = 真; 出力.戻る条件復帰 = 真; 出力.直接再読込復帰 = 真; 出力.意味検索維持 = 真; 出力.詳細意味順維持 = 真; 出力.公開所属維持 = 真; 出力.解除維持 = 真` | 320 R15/§4.2、100 LG-05/07/11、A-RD04/A-RD11/A-CW06 |
