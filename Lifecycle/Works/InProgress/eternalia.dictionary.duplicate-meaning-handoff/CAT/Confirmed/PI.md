---
cat_version: '0.3'
kind: pi
id: eternalia.dictionary.duplicate-meaning-handoff.pi
status: confirmed
process: eternalia.dictionary.duplicate-meaning-handoff
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/209
refs: []
base_revision: aafcfb5a9e8ac643eb8cf9052697b9bde462773e
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 追加列の準備（実値列の観測射影）

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.dictionary.author-edit | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.既存件数 | 受信 | integer[0..30] | 必須 |
| 入力.追加件数 | 受信 | integer[0..30] | 必須 |
| 出力.受理 | 送信 | 真偽 | 必須 |
| 出力.返却件数 | 送信 | integer | 必須 |
| 出力.入力不変 | 送信 | 真偽 | 必須 |
| 出力.内容順序保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| prepare | 受付 | 引継ぎ列準備 |

## 制約
| 式 |
| --- |
