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
# TCE: 公開対象の確認と結果不明時の再操作

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| review | 公開管理操作 | `入力.操作 == "三件を確認"` | 1 | `出力.確認中 = 真; 出力.選択行数 = 3; 出力.結果未確認 = 偽; 出力.別行日時あり = 真` | PB-05/06、320 A16/§4.3、230、AC-94/R-07/R-11 |
| cancel | 公開管理操作 | `入力.操作 == "取消"` | 1 | `出力.確認中 = 偽; 出力.選択行数 = 3; 出力.結果未確認 = 偽; 出力.別行日時あり = 真` | PB-05/06、320 A16/§4.3、230、AC-94/R-07/R-11 |
| lost | 公開管理操作 | `入力.操作 == "競合と応答喪失"` | 1 | `出力.確認中 = 偽; 出力.選択行数 = 2; 出力.結果未確認 = 真; 出力.別行日時あり = 真` | PB-05/06、320 A16/§4.3、230、AC-94/R-07/R-11 |
| retry | 公開管理操作 | `入力.操作 == "失敗分を再試行"` | 1 | `出力.確認中 = 偽; 出力.選択行数 = 0; 出力.結果未確認 = 偽; 出力.別行日時あり = 真` | PB-05/06、320 A16/§4.3、230、AC-94/R-07/R-11 |
| unknown | 公開管理操作 | `入力.操作 == "読戻しに失敗"` | 1 | `出力.確認中 = 偽; 出力.選択行数 = 1; 出力.結果未確認 = 真; 出力.別行日時あり = 真` | PB-05/06、320 A16/§4.3、230、AC-94/R-07/R-11 |
| ack | 公開管理操作 | `入力.操作 == "再読込後に確認"` | 1 | `出力.確認中 = 偽; 出力.選択行数 = 0; 出力.結果未確認 = 偽; 出力.別行日時あり = 真` | PB-05/06、320 A16/§4.3、230、AC-94/R-07/R-11 |
