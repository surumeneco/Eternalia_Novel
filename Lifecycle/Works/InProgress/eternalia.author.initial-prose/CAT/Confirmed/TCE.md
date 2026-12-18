---
cat_version: '0.3'
kind: tce
id: eternalia.author.initial-prose.tce
status: confirmed
process: eternalia.author.initial-prose
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
refs: ["eternalia.author.initial-prose.pi"]
base_revision: e96445adc3ceb75946ce468539d7de43dfae0c4a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 作成文章と編集ラベル

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| prose | 検証 | `入力.条件 == "初期文章"` | 1 | `出力.系列概要 = 真; 出力.編概要 = 真; 出力.部梗概 = 真; 出力.文法解説 = 真` | 320 E01/E02/E03/E11、230 §3.2、SR-01/02、WR-01、LG-04 |
