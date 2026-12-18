---
cat_version: '0.3'
kind: pi
id: eternalia.node.move-order.pi
status: confirmed
process: eternalia.node.move-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: af61f95c140c3e987f04c3bc074086a02ff8a1d0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# PI: 選択された設定と同一シリーズ移動先の所属変更

本PIは有効な対象・移動先・改訂を照合済みの所属移動断面。指定移動先への所属はDriverで対象の実レコードから確認する。移動対象の識別・認可・改訂検査は既存API契約を保持し、本断面でそれらの合格を主張しない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author.settings | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.成功 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| move | 受付 | 設定所属移動 |

## 制約
| 式 |
| --- |
