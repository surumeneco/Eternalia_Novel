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
# PI: 必須入力のエラーと再入力

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{空欄を検証,再入力} | 必須 |
| 出力.値あり | 送信 | 真偽 | 必須 |
| 出力.必須エラー | 送信 | 真偽 | 必須 |
| 出力.エラー説明 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| edit | 受付 | 必須欄編集 |

## 制約
| 式 |
| --- |
