---
cat_version: '0.3'
kind: pi
id: eternalia.author.series-management-ui.pi
status: confirmed
process: eternalia.author.series-management-ui
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: fa389aaaa5654ec99b601c2466604c7183ce10d7
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: シリーズ別管理画面の操作観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{シリーズ管理導線,メモの所属保存削除,タグマスタの所属管理} | 必須 |
| 出力.管理表示一致 | 送信 | 真偽 | 必須 |
| 出力.所属操作一致 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| manage | 受付 | 管理操作 |

## 制約
| 式 |
| --- |
