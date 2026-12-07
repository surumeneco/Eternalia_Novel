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
# Process: 辞書編集の件数上限表示

320 §2.4 RepeatCollection/Button・§4.2.1・§5、A-CW05、LG-02/05/06/11。既存の実装上限（文字120、品詞50、意味30、各意味の語源12）は変更しない。件数が上限に達した場合、無効な追加操作の近傍に対象と上限件数を表示する。上限未満へ削除すると追加が可能となり、その理由表示は不要になる。再追加で上限に達すれば再表示する。先頭と末尾の既存追加入口、各集合の所属、未保存編集と明示保存の境界を維持する。既定の日英表示を維持する。以下は使い捨てDBと正規作者画面の四集合における境界断面の観測であり、全状態の一般証明や上限値の新規決定ではない。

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
| 上限表示確認 | eternalia.dictionary.collection-limit-feedback.pi/inspect |
