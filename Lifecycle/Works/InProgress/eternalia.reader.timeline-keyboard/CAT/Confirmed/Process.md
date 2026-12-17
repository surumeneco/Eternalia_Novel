---
cat_version: '0.3'
kind: process
id: eternalia.reader.timeline-keyboard
status: confirmed
process: eternalia.reader.timeline-keyboard
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: d1c1ef95c76d1f023de13757d5d1fbfed5ec4aed
refs: ["eternalia.reader.timeline-keyboard.pi", "eternalia.reader.timeline-keyboard.tce"]
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# Process: eternalia.reader.timeline-keyboard

読者が公開年表の比較表でキーボード操作をしたときの表示対象を扱う（TL-03/04、DS-05、320 R19・§4.2.2、400 AC-42/68/96、420 RD12・DS11）。対象は移動可能な公開候補・列見出しリンク・出来事リンクに限る。移動先の識別と表示は同じ操作に属する。表示基準の確定、比較対象の変更、公開判定と換算は既存の年表比較の責務である。画面上の露出と固定列との関係は visibility の実画面検査で確認する。

## 契約

閉世界: 真

## 境界

| PI |
| --- |
| eternalia.reader.timeline-keyboard.pi |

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
| 焦点移動 | eternalia.reader.timeline-keyboard.pi/move |
