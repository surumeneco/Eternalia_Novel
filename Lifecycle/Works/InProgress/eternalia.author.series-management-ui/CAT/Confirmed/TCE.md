---
cat_version: '0.3'
kind: tce
id: eternalia.author.series-management-ui.tce
status: confirmed
process: eternalia.author.series-management-ui
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.series-management-ui.pi"]
base_revision: fa389aaaa5654ec99b601c2466604c7183ce10d7
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: シリーズ別管理導線・操作

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| navigation | 管理操作 | `入力.条件 == "シリーズ管理導線"` | 1 | `出力.管理表示一致 = 真; 出力.所属操作一致 = 真` | U27、CM-02/12/13、A03/A17/A19/E14 |
| memo | 管理操作 | `入力.条件 == "メモの所属保存削除"` | 1 | `出力.管理表示一致 = 真; 出力.所属操作一致 = 真` | U27、CM-02/12/13、A03/A17/A19/E14 |
| tag | 管理操作 | `入力.条件 == "タグマスタの所属管理"` | 1 | `出力.管理表示一致 = 真; 出力.所属操作一致 = 真` | U27、CM-02/12/13、A03/A17/A19/E14 |
