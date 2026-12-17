---
kind: tce
id: eternalia.author.preset-limit-feedback.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.preset-limit-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/8dd33599c4165d002d97e4534220ca2d1d0442a4/Lifecycle/Works/InProgress/eternalia.author.preset-row-identity/CAT/Confirmed/Process.md
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 8dd33599c4165d002d97e4534220ca2d1d0442a4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.preset-limit-feedback.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: プリセットの追加と削除

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| append | 行編集 | `入力.操作 == "追加" かつ 状態.件数 < 29` | 1 | `出力.追加可 = 真; 出力.理由表示 = 偽; 状態.件数 = 状態.件数 + 1` | 320 RepeatCollection/§5、100 ST-03、A-CW05/A-LC05 |
| reach | 行編集 | `入力.操作 == "追加" かつ 状態.件数 == 29` | 1 | `出力.追加可 = 偽; 出力.理由表示 = 真; 状態.件数 = 30` | 320 RepeatCollection/§5、100 ST-03、A-CW05/A-LC05 |
| full | 行編集 | `入力.操作 == "追加" かつ 状態.件数 == 30` | 1 | `出力.追加可 = 偽; 出力.理由表示 = 真; 状態.件数 = 30` | 320 RepeatCollection/§5、100 ST-03、A-CW05/A-LC05 |
| restore | 行編集 | `入力.操作 == "削除" かつ 状態.件数 == 30` | 1 | `出力.追加可 = 真; 出力.理由表示 = 偽; 状態.件数 = 29` | 320 RepeatCollection/§5、100 ST-03、A-CW05/A-LC05 |
| remove | 行編集 | `入力.操作 == "削除" かつ 状態.件数 > 0 かつ 状態.件数 < 30` | 1 | `出力.追加可 = 真; 出力.理由表示 = 偽; 状態.件数 = 状態.件数 - 1` | 320 RepeatCollection/§5、100 ST-03、A-CW05/A-LC05 |
| empty | 行編集 | `入力.操作 == "削除" かつ 状態.件数 == 0` | 1 | `出力.追加可 = 真; 出力.理由表示 = 偽; 状態.件数 = 0` | 320 RepeatCollection/§5、100 ST-03、A-CW05/A-LC05 |
