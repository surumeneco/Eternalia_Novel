---
kind: tce
id: eternalia.author.publication-grid.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-grid
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 0f39fd4373fbbacbd57a36b8df0838d4a08c9b4b
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.publication-grid.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 公開管理の比較・選択・結果保護

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| grid | 公開管理 | `入力.条件 == "同系列と混在結果"` | 1 | `出力.同系列表 = 真; 出力.資料種別と日時絞込 = 真; 出力.日時順 = 真; 出力.範囲逆転 = 真; 出力.狭幅表操作 = 真; 出力.非表示選択明示 = 真; 出力.取消保持 = 真; 出力.対象固定 = 真; 出力.部分結果 = 真; 出力.不明再試行保護 = 真; 出力.失敗のみ再試行 = 真; 出力.別行日時保持 = 真; 出力.読戻し失敗保護 = 真` | PB-05/06、320 A16/§4.3、230、AC-94/R-07/R-11 |
