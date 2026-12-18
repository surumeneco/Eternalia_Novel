---
kind: process
id: eternalia.dictionary.collection-limit-feedback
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
refs: ["eternalia.dictionary.collection-limit-feedback.pi", "eternalia.dictionary.collection-limit-feedback.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 辞書編集の連続編集

320 RepeatCollection・§4.2.1、420 CW05、LG-02/05/06/11。文字・品詞・意味・語源の各集合で、追加、対象行の削除、再追加を続けて行える。操作した集合の他の行、他の集合、保存済みの入力を維持する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.dictionary.collection-limit-feedback.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 連続編集確認 | eternalia.dictionary.collection-limit-feedback.pi/inspect |
