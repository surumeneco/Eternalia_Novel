---
kind: pi
id: eternalia.author.management-entry-context.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.management-entry-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: da81744c9545f9099158078f9deb091734a329b1
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 管理入口の実画面観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{管理入口} | 必須 |
| 出力.祖先 | 送信 | 真偽 | 必須 |
| 出力.現在地 | 送信 | 真偽 | 必須 |
| 出力.所属 | 送信 | 真偽 | 必須 |
| 出力.取得失敗時の名称非露出 | 送信 | 真偽 | 必須 |
| 出力.領域復旧 | 送信 | 真偽 | 必須 |
| 出力.匿名保護 | 送信 | 真偽 | 必須 |
| 出力.狭幅 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open | 受付 | 管理入口閲覧 |

## 制約
| 式 |
| --- |
