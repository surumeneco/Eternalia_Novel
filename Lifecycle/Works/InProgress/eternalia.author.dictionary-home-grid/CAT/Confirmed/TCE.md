---
cat_version: '0.3'
kind: tce
id: eternalia.author.dictionary-home-grid.tce
status: confirmed
process: eternalia.author.dictionary-home-grid
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
refs: ["eternalia.author.dictionary-home-grid.pi"]
base_revision: 79cf78961f7d89bcb7968c8b9b2c352987672883
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: A12の管理ホーム観測断面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| home | 表示 | `入力.条件 == "辞書管理"` | 1 | `出力.言語一覧適合 = 真; 出力.使用時期適合 = 真; 出力.正規導線適合 = 真; 出力.書込みなし = 真` | 200/230 §3.2/320 A12/U09/U20/LG-01/LG-11 |
