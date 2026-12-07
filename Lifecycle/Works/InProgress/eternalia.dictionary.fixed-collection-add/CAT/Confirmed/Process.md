---
kind: process
id: eternalia.dictionary.fixed-collection-add
cat_version: '0.3'
status: confirmed
process: eternalia.dictionary.fixed-collection-add
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 86089ff76b033f12ac3b5315e44861daee2917c1
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.dictionary.fixed-collection-add.pi", "eternalia.dictionary.fixed-collection-add.tce"]
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# Process: 辞書編集の固定位置追加

220 §1.1（11/27利用者明示原則②）、320 RepeatCollection、A-LC01、LG-02/05/06/11。文字・品詞・意味・語源の各可変集合で、既存の末尾追加を維持し、集合の先頭にも同じ追加操作を配置する。空集合では先頭・末尾が同位置のため一入口とする。どちらの操作も当該集合に同じ初期値の要素を一件末尾追加し、既存要素の内容・順序と他集合を保持する。語源は当該意味内に限定する。既存の追加上限、無効入力、手動順、保存・公開の境界を変えない。以下は使い捨てDBと正規作者編集ページで空・少数集合を操作する固定断面であり、全入力・上限の一般証明を主張しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.dictionary.fixed-collection-add.pi |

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
| 追加操作確認 | eternalia.dictionary.fixed-collection-add.pi/inspect |
