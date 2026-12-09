---
kind: pi
id: eternalia.author.character-following-editor.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.character-following-editor
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 20beb1d3b00e36a892633d860e87eb017749e449
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 後続関係編集の実ブラウザ断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{後続関係編集} | 必須 |
| 出力.最大件数時の後続欄限定 | 送信 | 真偽 | 必須 |
| 出力.選択元と後続先の識別 | 送信 | 真偽 | 必須 |
| 出力.入力と関係の保存維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 後続関係編集 |

## 制約
| 式 |
| --- |
