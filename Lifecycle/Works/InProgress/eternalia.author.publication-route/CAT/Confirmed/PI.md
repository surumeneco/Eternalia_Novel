---
kind: pi
id: eternalia.author.publication-route.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 14dbaefaab1280d4cd721856bba689b726ee0de1
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# PI: 公開管理経路の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{作者と匿名の正規旧経路および所属指定} | 必須 |
| 出力.旧経路廃止 | 送信 | 真偽 | 必須 |
| 出力.正規所属限定 | 送信 | 真偽 | 必須 |
| 出力.正規往復 | 送信 | 真偽 | 必須 |
| 出力.対象指定隔離 | 送信 | 真偽 | 必須 |
| 出力.匿名保護 | 送信 | 真偽 | 必須 |
| 出力.未登録シリーズ保護 | 送信 | 真偽 | 必須 |
| 出力.閲覧時変更なし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 経路確認 |

## 制約
| 式 |
| --- |
