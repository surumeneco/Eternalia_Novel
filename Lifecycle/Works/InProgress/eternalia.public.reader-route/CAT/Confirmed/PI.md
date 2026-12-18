---
kind: pi
id: eternalia.public.reader-route.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.reader-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: bc734a648719e54a034798e3f94b90a34eb8b2f9
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# PI: 公開閲覧経路の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.public | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{読者正規経路と作者作成導線の固定検証断面} | 必須 |
| 出力.旧閲覧経路廃止 | 送信 | 真偽 | 必須 |
| 出力.正規閲覧経路 | 送信 | 真偽 | 必須 |
| 出力.公開境界維持 | 送信 | 真偽 | 必須 |
| 出力.ジャンプ正規化 | 送信 | 真偽 | 必須 |
| 出力.作成導線維持 | 送信 | 真偽 | 必須 |
| 出力.閲覧時変更なし | 送信 | 真偽 | 必須 |
| 出力.ジャンプ失敗再試行 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 経路確認 |

## 制約
| 式 |
| --- |
