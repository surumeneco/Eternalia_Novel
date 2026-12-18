---
kind: pi
id: eternalia.author.admin-grid-filters.pi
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
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 名称と作成日時による一覧絞込

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{適用,解除} | 必須 |
| 入力.名称 | 受信 | enum{なし,対象,先行,該当なし} | 必須 |
| 入力.期間 | 受信 | enum{なし,終了のみ,開始のみ,同時刻,逆転} | 必須 |
| 出力.対象行 | 送信 | 真偽 | 必須 |
| 出力.先行行 | 送信 | 真偽 | 必須 |
| 出力.旧行 | 送信 | 真偽 | 必須 |
| 出力.範囲エラー | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| filter | 受付 | 絞込変更 |

## 制約
| 式 |
| --- |
