---
kind: process
id: eternalia.author.preset-limit-feedback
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
refs: ["eternalia.author.preset-limit-feedback.pi", "eternalia.author.preset-limit-feedback.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: カテゴリ設定項目プリセットの連続編集

100 ST-03、320 RepeatCollection、420 CW05・LC05。追加するたびに末尾に空の行を作り、削除では対象の行だけを除く。存続する行の名称・本文・相対順を保つ。編集した内容を確定するまで保存済みのプリセットを保つ。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.preset-limit-feedback.pi |

## 仕様状態
| ID | Domain |
| --- | --- |
| 状態.件数 | 整数[0..] |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 行編集 | eternalia.author.preset-limit-feedback.pi/edit |
