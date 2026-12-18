---
kind: pi
id: eternalia.author.grid-context.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 1deece15594de33729c5f34939e6a25575a89e22
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 管理一覧の実表示

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{正規管理一覧} | 必須 |
| 出力.現在地 | 送信 | enum{非リンク,欠落,不一致} | 必須 |
| 出力.祖先 | 送信 | enum{正規,不一致} | 必須 |
| 出力.所属 | 送信 | enum{一致,不一致} | 必須 |
| 出力.取得失敗時の名称 | 送信 | enum{非露出,露出} | 必須 |
| 出力.再取得 | 送信 | enum{復旧,未復旧} | 必須 |
| 出力.匿名 | 送信 | enum{保護,露出} | 必須 |
| 出力.狭幅 | 送信 | enum{収まる,欠落,はみ出す} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open | 受付 | 管理一覧の閲覧 |

## 制約
| 式 |
| --- |
