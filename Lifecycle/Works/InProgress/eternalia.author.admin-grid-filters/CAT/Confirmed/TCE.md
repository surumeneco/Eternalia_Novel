---
kind: tce
id: eternalia.author.admin-grid-filters.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-grid-filters
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
base_revision: cfb628dc02e0ce9671d00ccc97003bcffabdae7a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-grid-filters.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 管理一覧の検索・日時絞込

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| grid.filters | 管理一覧検索 | `入力.断面 == "全種管理一覧"` | 1 | `出力.名称検索画面数 = 12; 出力.解除画面数 = 12; 出力.日時種類数 = 4; 出力.作成時刻維持 = 真; 出力.旧記録と投影 = 真; 出力.片側範囲 = 真; 出力.条件併用 = 真; 出力.逆転範囲 = 真; 出力.作者境界とデータ保持 = 真` | CM-14、230 §3.2/5、320 A02–15 |
