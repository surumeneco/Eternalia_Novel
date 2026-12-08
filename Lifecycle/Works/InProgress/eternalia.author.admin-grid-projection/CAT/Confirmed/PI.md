---
kind: pi
id: eternalia.author.admin-grid-projection.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-grid-projection
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 614cb388681ae7d87466a765f51fefc196b16df6
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 管理グリッド取得の実HTTP・ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{一覧取得} | 必須 |
| 出力.取得範囲と項目の限定 | 送信 | 真偽 | 必須 |
| 出力.作者認可と不正scopeの境界 | 送信 | 真偽 | 必須 |
| 出力.既存12種一覧と所属の維持 | 送信 | 真偽 | 必須 |
| 出力.公開祖先と日時および永続データの維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 一覧取得 |

## 制約
| 式 |
| --- |
