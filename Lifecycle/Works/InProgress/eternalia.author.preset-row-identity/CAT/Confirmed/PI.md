---
kind: pi
id: eternalia.author.preset-row-identity.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.preset-row-identity
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 9d8578548ebe0e1459e7521e8d0ee8317e6e0951
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: プリセット編集の実ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{プリセット編集} | 必須 |
| 出力.編集移動時の行同一性 | 送信 | 真偽 | 必須 |
| 出力.削除後の連続操作フォーカス | 送信 | 真偽 | 必須 |
| 出力.入力順序と保存形式の維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | プリセット編集 |

## 制約
| 式 |
| --- |
