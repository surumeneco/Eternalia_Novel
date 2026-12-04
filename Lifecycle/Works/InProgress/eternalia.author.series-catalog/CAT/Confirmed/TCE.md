---
cat_version: '0.3'
kind: tce
id: eternalia.author.series-catalog.tce
status: confirmed
process: eternalia.author.series-catalog
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: ["eternalia.author.series-catalog.pi"]
base_revision: 254b5848b00bce95e6b166fb2e5c5cd3ff5f18d1
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: シリーズ境界とメモの論理削除

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| scope | 管理操作 | `入力.条件 == "一覧所属分離"` | 1 | `出力.応答一致 = 真; 出力.永続状態一致 = 真` | CM-02/12/13、300/310 |
| unique | 管理操作 | `入力.条件 == "タグ一意性"` | 1 | `出力.応答一致 = 真; 出力.永続状態一致 = 真` | CM-02/12/13、300/310 |
| cross | 管理操作 | `入力.条件 == "越境書込み拒否"` | 1 | `出力.応答一致 = 真; 出力.永続状態一致 = 真` | CM-02/12/13、300/310 |
| delete | 管理操作 | `入力.条件 == "メモ論理削除"` | 1 | `出力.応答一致 = 真; 出力.永続状態一致 = 真` | CM-02/12/13、300/310 |
| series-delete | 管理操作 | `入力.条件 == "シリーズ削除保護"` | 1 | `出力.応答一致 = 真; 出力.永続状態一致 = 真` | CM-02/12/13、300/310 |
| invalid-series | 管理操作 | `入力.条件 == "所属不正"` | 1 | `出力.応答一致 = 真; 出力.永続状態一致 = 真` | CM-02/12/13、300/310 |
