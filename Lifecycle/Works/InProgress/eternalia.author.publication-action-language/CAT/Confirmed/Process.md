---
kind: process
id: eternalia.author.publication-action-language
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-action-language
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 3d852fa805ae97ea9bb81f5e6c4dacedaa8dd332
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.publication-action-language.pi", "eternalia.author.publication-action-language.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 個別公開操作の意味に即した表示

320 §4.3 U26（2026-12-02決定）、PB-16/18、A-PB07。保存済み下書きを公開版にする操作の表示語を、公開設定と公開版の有無から決める。単語の非公開指定を維持する既存操作は公開を約束しない。祖先遮断・予約は自身の設定と区別する。個別編集と公開管理の各行で同一判定を使用する。API・DB・保存操作・公開設定変更・一括操作の意味は変更しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.publication-action-language.pi |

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
| 公開操作表示 | eternalia.author.publication-action-language.pi/inspect |
