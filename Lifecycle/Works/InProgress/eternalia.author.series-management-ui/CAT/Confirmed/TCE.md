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
# TCE: シリーズ別の管理先とメモ・タグの変更

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| navigate | 系列管理 | `入力.操作 == "管理先を開く"` | 1 | `出力.表示先 = "タグ"; 出力.メモ = "元の内容"; 出力.新規タグ = 偽` | U27、CM-02/12/13、A03/A17/A19/E14 |
| save | 系列管理 | `入力.操作 == "メモ保存"` | 1 | `出力.表示先 = "メモ"; 出力.メモ = "更新済"; 出力.新規タグ = 偽` | U27、CM-02/12/13、A03/A17/A19/E14 |
| cancel | 系列管理 | `入力.操作 == "メモ削除取消"` | 1 | `出力.表示先 = "メモ"; 出力.メモ = "更新済"; 出力.新規タグ = 偽` | U27、CM-02/12/13、A03/A17/A19/E14 |
| remove | 系列管理 | `入力.操作 == "メモ削除"` | 1 | `出力.表示先 = "メモ"; 出力.メモ = "なし"; 出力.新規タグ = 偽` | U27、CM-02/12/13、A03/A17/A19/E14 |
| create | 系列管理 | `入力.操作 == "タグ追加"` | 1 | `出力.表示先 = "タグ"; 出力.メモ = "元の内容"; 出力.新規タグ = 真` | U27、CM-02/12/13、A03/A17/A19/E14 |
