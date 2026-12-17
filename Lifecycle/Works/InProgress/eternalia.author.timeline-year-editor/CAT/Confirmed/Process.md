---
cat_version: '0.3'
kind: process
id: eternalia.author.timeline-year-editor
status: confirmed
process: eternalia.author.timeline-year-editor
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.timeline-year-editor.pi", "eternalia.author.timeline-year-editor.tce"]
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# Process: 年表編集の年入力・換算プレビュー

TL-01/02/03/05/07、320 E12/E13、A-ED04。年代区分の新規作成・編集は名称、相対年数、概要を入力可能とし、出来事は固定された所属区分、区分内年、名称・説明、読取り基準年代区分名・換算年、既存共通資料参照を表示する。永続基準区分は安定IDで識別し、その0年を基準に区分の相対年を入力する。出来事の基準年 E+R−R基準 は同一シリーズの親区分の下書き値と未保存の区分内年から算出し、基準名称を併記する。基準区分のライフサイクルは eternalia.timeline.reference-integrity の契約に従う。初回作成では0を固定表示し、基準区分を改名・編集するときも相対年0は編集不可とする。基準以外の区分は同一系列の基準名称を明示して相対年を入力する。入力前・未設定・換算不能を0と混同しない。0・負・正を許す。非基準区分相対年の欠損は保存不可。入力安全整数範囲、導出値の厳密表示、出来事年欠損は reference-integrity に従う。不正値を識別し、書込みを実行せず入力保持。合法値の新規/編集は下書きの名称・説明・年数を保存し、公開操作を暗黙実行しない。年数のみの入力も未保存変更として破棄確認する。親区分変更・公開実効状態・共通資料パネルのメモ対応は別Work。本PIは固定の作者データに対する実Vue観測を対象とし、任意入力や実DBの一般証明ではない。

区分基準からの換算結果と保存の種別を区別する。区分内年を未設定とした出来事はそのまま保存できる。必須の相対年がない場合、小数、安全な範囲を外れた数値、取消では変更を送らない。未保存の項目、親子関係、他の行と保存後の読戻しは編集操作と合わせて照合する。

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
