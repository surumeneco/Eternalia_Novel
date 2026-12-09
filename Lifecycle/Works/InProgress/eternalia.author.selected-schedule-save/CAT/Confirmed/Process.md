---
kind: process
id: eternalia.author.selected-schedule-save
cat_version: '0.3'
status: confirmed
process: eternalia.author.selected-schedule-save
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 6a6ae67b56ae088a35de88f6a4271ef959a7f06a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.selected-schedule-save.pi","eternalia.author.selected-schedule-save.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 選択行の入力済み公開日時の一括保存

PB-06、A-PB04、320 §4.3、AC-94/R-07。2026-12-09利用者は方式B（各行に入力した日時の一括保存）を確定。表示中の選択・日時変更あり・公開版あり・妥当な日時・改訂一致・結果既知の対象に限り、同一シリーズで個別入力済み日時を一括保存する。適用不可の選択は理由を示して全体の確定を止め、無言除外しない。確認時に対象ID、期待改訂、所属/名称、旧日時と新日時、公開設定を固定。空欄は公開設定が公開ならサーバー現在時刻、非公開なら未設定。取消は無変更、実行は各行の既存visibility操作で同じ公開設定・個別日時・期待改訂を送る。公開版/下書き/他行入力を維持する。行別成功・確定失敗・結果未確認を区別し、成功は選択解除・同期、失敗だけ再試行可、結果未確認は再取得・明示確認後に再選択。個別日時保存、公開・反映・非公開の既存操作を維持。一律日時設定と新規APIは対象外。PI/TCEは実HTTP・DB・Chromiumの有限観測であり、一般の任意集合・全並行動作の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.selected-schedule-save.pi |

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
| 日時一括保存 | eternalia.author.selected-schedule-save.pi/inspect |
