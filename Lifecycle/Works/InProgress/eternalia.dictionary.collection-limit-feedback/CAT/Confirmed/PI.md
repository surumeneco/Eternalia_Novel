---
kind: pi
id: eternalia.dictionary.collection-limit-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.dictionary.collection-limit-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: ff06f1e22fe536b9ef8b5d57e0f3461769ba69a9
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 追加と削除の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{四集合の追加と削除} | 必須 |
| 出力.文字の追加と削除 | 送信 | 真偽 | 必須 |
| 出力.品詞の追加と削除 | 送信 | 真偽 | 必須 |
| 出力.意味の追加と削除 | 送信 | 真偽 | 必須 |
| 出力.語源の追加と削除 | 送信 | 真偽 | 必須 |
| 出力.他の集合と保存済み入力を保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 連続編集確認 |

## 制約
| 式 |
| --- |
