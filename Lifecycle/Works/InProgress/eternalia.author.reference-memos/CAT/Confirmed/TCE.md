---
cat_version: '0.3'
kind: tce
id: eternalia.author.reference-memos.tce
status: confirmed
process: eternalia.author.reference-memos
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.reference-memos.pi"]
base_revision: d85e410dc692e11606b2a40ee657a4a4e8a60e8b
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 資料範囲・読取り操作

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| memo | 資料参照 | `入力.条件 == "私的メモ参照"` | 1 | `出力.資料表示一致 = 真; 出力.読取と入力保持 = 真` | WR-04/ST-06/LG-10/TL-07、G12 |
| other | 資料参照 | `入力.条件 == "他系列の除外"` | 1 | `出力.資料表示一致 = 真; 出力.読取と入力保持 = 真` | WR-04/ST-06/LG-10/TL-07、G12 |
| switch | 資料参照 | `入力.条件 == "所属変更時の古い応答除外"` | 1 | `出力.資料表示一致 = 真; 出力.読取と入力保持 = 真` | WR-04/ST-06/LG-10/TL-07、G12 |
| failure | 資料参照 | `入力.条件 == "取得失敗と再試行"` | 1 | `出力.資料表示一致 = 真; 出力.読取と入力保持 = 真` | WR-04/ST-06/LG-10/TL-07、G12 |
