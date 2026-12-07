---
kind: pi
id: eternalia.ui.form-control-consistency.pi
cat_version: '0.3'
status: confirmed
process: eternalia.ui.form-control-consistency
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: f8fc8a3b4a4a5dc45f5c9cdddc878b003aec7d45
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# PI: 実ブラウザ入力面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{入力面} | 必須 |
| 出力.同役割の枠と余白 | 送信 | 真偽 | 必須 |
| 出力.入力境界の視認性 | 送信 | 真偽 | 必須 |
| 出力.ラベル間隔 | 送信 | 真偽 | 必須 |
| 出力.狭幅収容 | 送信 | 真偽 | 必須 |
| 出力.入力状態維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open | 受付 | 入力面閲覧 |

## 制約
| 式 |
| --- |
