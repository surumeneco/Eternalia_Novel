---
kind: pi
id: eternalia.author.admin-series-context-read.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-series-context-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 97291dcf78d10c7076519059ee2ca1866648ed12
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: シリーズ管理先の名称と読み出し境界

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.要求 | 受信 | enum{作者のシリーズ,削除済み,シリーズ以外,存在しないID,未認証,作者以外} | 必須 |
| 出力.応答 | 送信 | 整数 | 必須 |
| 出力.シリーズ名 | 送信 | enum{対象,なし} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| read | 受付 | 管理先を開く |

## 制約
| 式 |
| --- |
