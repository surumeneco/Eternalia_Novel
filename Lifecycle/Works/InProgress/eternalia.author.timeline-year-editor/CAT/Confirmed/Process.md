---
cat_version: '0.3'
kind: process
id: eternalia.author.timeline-year-editor
status: confirmed
process: eternalia.author.timeline-year-editor
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.timeline-year-editor.pi", "eternalia.author.timeline-year-editor.tce"]
base_revision: 154cf0d05293253731d02438fb100f4a6e48b156
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 年表編集の年入力・換算プレビュー

TL-01/02/03/05/07、320 E12/E13、A-ED04。年代区分の新規作成・編集は名称、相対年数、概要を入力可能とし、出来事は固定された所属区分、区分内年、名称・説明、読取り共通年、既存共通資料参照を表示する。区分0年に対応する共通年は入力相対年数、出来事の共通年 C=R+E は同一シリーズの親区分の下書き値と未保存の区分内年から算出する。入力前・未設定・換算不能を0と混同しない。整数の受理範囲、符号、空値、上限は既存API契約を維持する。不正な非空値を識別し、書込みを実行せず入力保持。合法値の新規/編集は下書きの名称・説明・年数を保存し、公開操作を暗黙実行しない。年数のみの入力も未保存変更として破棄確認する。親区分変更・公開実効状態・共通資料パネルのメモ対応は別Work。本PIは固定の作者データに対する実Vue観測を対象とし、任意入力や実DBの一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.timeline-year-editor.pi |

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
| 編集入力 | eternalia.author.timeline-year-editor.pi/edit |
