---
kind: pi
id: eternalia.author.editor-field-validation.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-field-validation
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: fa047b8ac426441841648e16b938a342232656bf
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 個別入力検証の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{項目別検証} | 必須 |
| 出力.必須欄特定 | 送信 | 真偽 | 必須 |
| 出力.整数欄特定 | 送信 | 真偽 | 必須 |
| 出力.日時欄特定 | 送信 | 真偽 | 必須 |
| 出力.入力保持 | 送信 | 真偽 | 必須 |
| 出力.不正時書込なし | 送信 | 真偽 | 必須 |
| 出力.修正後解除 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| validate | 受付 | 検証 |

## 制約
| 式 |
| --- |
