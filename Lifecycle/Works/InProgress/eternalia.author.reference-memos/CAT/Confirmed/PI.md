---
cat_version: '0.3'
kind: pi
id: eternalia.author.reference-memos.pi
status: confirmed
process: eternalia.author.reference-memos
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: d85e410dc692e11606b2a40ee657a4a4e8a60e8b
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 共通資料パネルのメモ表示観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{私的メモ参照,他系列の除外,所属変更時の古い応答除外,取得失敗と再試行} | 必須 |
| 出力.資料表示一致 | 送信 | 真偽 | 必須 |
| 出力.読取と入力保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| reference | 受付 | 資料参照 |

## 制約
| 式 |
| --- |
