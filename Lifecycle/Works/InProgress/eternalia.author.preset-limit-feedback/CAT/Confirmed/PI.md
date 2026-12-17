---
kind: pi
id: eternalia.author.preset-limit-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.preset-limit-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/8dd33599c4165d002d97e4534220ca2d1d0442a4/Lifecycle/Works/InProgress/eternalia.author.preset-row-identity/CAT/Confirmed/Process.md
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 8dd33599c4165d002d97e4534220ca2d1d0442a4
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: プリセットの追加と削除

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{追加,削除} | 必須 |
| 出力.追加可 | 送信 | 真偽 | 必須 |
| 出力.理由表示 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| edit | 受付 | 行編集 |

## 制約
| 式 |
| --- |
