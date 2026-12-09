---
kind: pi
id: eternalia.reader.search-context-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.reader.search-context-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 7d375f5097ed12d77eee54c317a6639e7511a1e3
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 公開検索の操作と観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{固定範囲と検索状態} | 必須 |
| 出力.固定シリーズ | 送信 | 真偽 | 必須 |
| 出力.未選択からの確定 | 送信 | 真偽 | 必須 |
| 出力.条件解除 | 送信 | 真偽 | 必須 |
| 出力.初期空 | 送信 | 真偽 | 必須 |
| 出力.取得失敗再試行 | 送信 | 真偽 | 必須 |
| 出力.公開範囲保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| search | 受付 | 公開検索確認 |

## 制約
| 式 |
| --- |
