---
kind: tce
id: eternalia.author.chapter-preview.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.chapter-preview
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: fa4d70b3a2cbe7a1a2a46a9eff2d06be368cae1e
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.chapter-preview.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 章プレビューの独立経路・表示元・復帰

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| preview | 確認 | `入力.条件 == "編集往復と直接訪問"` | 1 | `出力.独立経路 = 真; 出力.未保存元明示 = 真; 出力.未保存本文 = 真; 出力.編集復帰 = 真; 出力.直接保存元明示 = 真; 出力.直接保存本文 = 真; 出力.プレビュー書込なし = 真; 出力.重複なし = 真; 出力.他系列遮断 = 真` | WR-06/CM-06、200、230、320 E04/E05、400 AC-03/81/R-06、A-ED06 |
