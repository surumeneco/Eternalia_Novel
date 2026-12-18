---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-keyboard.pi
status: confirmed
process: eternalia.reader.timeline-keyboard
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: d1c1ef95c76d1f023de13757d5d1fbfed5ec4aed
refs: []
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# PI: eternalia.reader.timeline-keyboard.pi

## 境界

| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目

| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{候補移動,リンク移動} | 必須 |
| 出力.対象一致 | 送信 | 真偽 | 必須 |
| 出力.基準維持 | 送信 | 真偽 | 必須 |
| 出力.焦点 | 送信 | enum{基準入力,リンク} | 必須 |
| 出力.可視 | 送信 | 真偽 | 必須 |

## 操作

| ID | 方向 | 起点 |
| --- | --- | --- |
| move | 受付 | 焦点移動 |

## 制約

| 式 |
| --- |

移動できる公開項目について実際のキー操作の前後を対にして観測する。移動先は操作前の公開候補順またはリンク順と方向から決める。対象一致は、移動先の安定IDと実際の強調候補・読み上げ対象またはフォーカス中のリンクのIDの一致。基準維持は、操作前の確定区分・左端の年数と操作後のそれぞれの一致。候補移動中は入力欄、リンク移動後は対象リンク自体に焦点があることを区別する。

可視はDomainSpecの各操作の表示条件を表す。各項目は実画面から観測する関係であり、空の識別子で公開対象を代用せず、製品APIへの真偽値の追加も求めない。
