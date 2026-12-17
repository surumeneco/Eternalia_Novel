---
cat_version: '0.3'
kind: process
id: eternalia.author.tag-selection-order
status: confirmed
process: eternalia.author.tag-selection-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tag-selection-order.pi", "eternalia.author.tag-selection-order.tce"]
base_revision: ea595e1a8b5bf7a76603653e04afb2fe3144644b
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 設定とメモのタグ選択順

CM-12、ST-04、CM-02、AC-48/58。作者が同じシリーズの設定とメモで共通のタグを編集し、明示保存して再び開く。選択IDに固有の件数上限は設けない。同一シリーズの未選択タグだけを末尾に追加し、解除は選択済みの対象だけを取り除く。再追加も末尾。別シリーズのタグを候補に含めない。

タグ選択中は本文等の入力と既存の保存内容を保つ。保存時には選択順を保持し、設定の下書き保存は公開版を変更しない。明示公開時のみタグ名のスナップショットを反映する。メモは非公開のままとする。タグ名の長さ、一般の通信容量、関連設定・プリセットの上限は変更しない。

同じタグを両画面で使ったときの関係をブラウザ、保存先の読戻し、匿名表示から観測する。件数制限の撤廃は任意の有効な選択列に適用し、具体的境界例の成功だけで全件数を証明しない。管理画面への往復は eternalia.author.tag-management-return が扱う。

各編集先で候補から末尾へ追加し、途中のタグを解除してから選び直す。表示列は変更前に対する順序関係で識別し、保存先の列と区別する。候補からの除外、未保存の文面、匿名読者に見えるタグ名と非公開メモは同じ編集操作の実接続検査に含める。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.tag-selection-order.pi |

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
| タグ編集 | eternalia.author.tag-selection-order.pi/edit |
