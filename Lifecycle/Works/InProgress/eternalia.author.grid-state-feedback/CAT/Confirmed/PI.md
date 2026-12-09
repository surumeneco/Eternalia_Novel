---
kind: pi
id: eternalia.author.grid-state-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-state-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: cd8a34c0ec1a4d3a779f265b2cf945701f867442
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 管理一覧の状態観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{空状態と取得失敗} | 必須 |
| 出力.初期空 | 送信 | 真偽 | 必須 |
| 出力.親未登録 | 送信 | 真偽 | 必須 |
| 出力.親選択待ち | 送信 | 真偽 | 必須 |
| 出力.絞込0件解除 | 送信 | 真偽 | 必須 |
| 出力.取得失敗再試行 | 送信 | 真偽 | 必須 |
| 出力.認証認可失敗分離 | 送信 | 真偽 | 必須 |
| 出力.所属保存境界 | 送信 | 真偽 | 必須 |
| 出力.タグ取得失敗と再試行 | 送信 | 真偽 | 必須 |
| 出力.タグ復旧時の所属入力保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 一覧状態確認 |

## 制約
| 式 |
| --- |
