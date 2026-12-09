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
# PI: 言語内検索と履歴復帰の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{言語内検索復帰} | 必須 |
| 出力.条件URL保持 | 送信 | 真偽 | 必須 |
| 出力.戻る条件復帰 | 送信 | 真偽 | 必須 |
| 出力.直接再読込復帰 | 送信 | 真偽 | 必須 |
| 出力.意味検索維持 | 送信 | 真偽 | 必須 |
| 出力.詳細意味順維持 | 送信 | 真偽 | 必須 |
| 出力.公開所属維持 | 送信 | 真偽 | 必須 |
| 出力.解除維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 辞書検索観測 |

## 制約
| 式 |
| --- |

実公開言語2件、同一意味/異なる意味の品詞と定義、複数意味の保存順、非公開単語を含むfixture。320/1280pxで同一語と品詞の組合せ、結果と短い意味、詳細の全意味、詳細から戻る/再読込/URL直接入力、解除、別言語への移動、非公開除外を実ブラウザ観測する。
