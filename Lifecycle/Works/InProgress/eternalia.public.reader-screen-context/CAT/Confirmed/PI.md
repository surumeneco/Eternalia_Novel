---
kind: pi
id: eternalia.public.reader-screen-context.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.reader-screen-context
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 5bf820001df22824a243f5d9e645f9df8ca09a42
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 公開画面の取得範囲と閲覧拒否

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.要求 | 受信 | enum{章詳細,年表,非公開設定,公開前,別シリーズ} | 必須 |
| 出力.応答 | 送信 | 整数 | 必須 |
| 出力.本文あり | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| read | 受付 | 公開資料を開く |

## 制約
| 式 |
| --- |
