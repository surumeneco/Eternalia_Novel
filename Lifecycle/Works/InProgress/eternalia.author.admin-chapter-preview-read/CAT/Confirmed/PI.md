---
kind: pi
id: eternalia.author.admin-chapter-preview-read.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-chapter-preview-read
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: faaca188836962c2c12efeb6c03f5c3f7214cfc4
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
---
# PI: 章プレビューの実HTTP・ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{章取得} | 必須 |
| 出力.取得範囲と項目の限定 | 送信 | 真偽 | 必須 |
| 出力.作者認可と不正scopeの境界 | 送信 | 真偽 | 必須 |
| 出力.保存済み本文とプレビューの維持 | 送信 | 真偽 | 必須 |
| 出力.公開稿非取得と永続データの維持 | 送信 | 真偽 | 必須 |
| 出力.正規現在地 | 送信 | 真偽 | 必須 |
| 出力.取得不能時現在地 | 送信 | 真偽 | 必須 |
| 出力.失敗時再試行と秘匿 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 章取得 |

## 制約
| 式 |
| --- |
