---
kind: pi
id: eternalia.author.admin-reference-read.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-reference-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 992d566329ce0171c8ba4ed2563357f014ad4d69
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 参考資料の実HTTP・ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{資料取得} | 必須 |
| 出力.検索結果と詳細の限定 | 送信 | 真偽 | 必須 |
| 出力.作者認可と所属境界 | 送信 | 真偽 | 必須 |
| 出力.四編集面と入力の維持 | 送信 | 真偽 | 必須 |
| 出力.検索意味と永続データの維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 資料取得 |

## 制約
| 式 |
| --- |
