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
# PI: 管理文脈取得の実HTTP・ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{文脈取得} | 必須 |
| 出力.対象シリーズ名のみの取得 | 送信 | 真偽 | 必須 |
| 出力.認証認可と不存在の境界 | 送信 | 真偽 | 必須 |
| 出力.管理画面の所属と取得失敗復旧 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 文脈取得 |

## 制約
| 式 |
| --- |
