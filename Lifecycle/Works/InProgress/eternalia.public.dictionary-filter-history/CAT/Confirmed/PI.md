---
kind: pi
id: eternalia.public.dictionary-filter-history.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.dictionary-filter-history
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
base_revision: 486b779f8fee8ef767abf00cbcd628d66329fee8
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 辞書の検索条件と一覧への復帰

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{詳細から戻る,再読込,条件付きURL,条件解除,別言語へ移動} | 必須 |
| 出力.検索語あり | 送信 | 真偽 | 必須 |
| 出力.品詞あり | 送信 | 真偽 | 必須 |
| 出力.一覧 | 送信 | enum{該当語,全語,別言語} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| navigate | 受付 | 単語一覧表示 |

## 制約
| 式 |
| --- |
