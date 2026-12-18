---
kind: pi
id: eternalia.author.admin-publication-order-read.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-publication-order-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 35ea2d891909242c9e5d7c1f068f31b23a36bf8a
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 公開管理と並べ替えの実HTTP・ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{管理取得} | 必須 |
| 出力.取得範囲と項目の限定 | 送信 | 真偽 | 必須 |
| 出力.作者認可と不正scopeの境界 | 送信 | 真偽 | 必須 |
| 出力.公開管理と10種並べ替えの維持 | 送信 | 真偽 | 必須 |
| 出力.公開祖先と改訂および永続データの維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 管理取得 |

## 制約
| 式 |
| --- |
