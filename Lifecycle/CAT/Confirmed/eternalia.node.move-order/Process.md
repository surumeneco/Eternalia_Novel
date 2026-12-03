---
cat_version: '0.3'
kind: process
id: eternalia.node.move-order
status: confirmed
process: eternalia.node.move-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.node.move-order.pi", "eternalia.node.move-order.tce"]
base_revision: af61f95c140c3e987f04c3bc074086a02ff8a1d0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# Process: 設定の下書き所属移動と順序の分離

100 ST-09・設定集の2026-11-12決定、300 の順序整合、400 AC-46、420 A-BE08 に基づく。下書き所属の変更は読者の公開済み所属・相対順・内容を変更しない。同一シリーズ内の別カテゴリへ合法な改訂番号で移動する対象Tipについて、移動先で既存の有効な同種項目の順序と重複させず末尾へ配置する。作者順と公開順を独立した仕様状態として保持する。公開先が異なる間は明示公開まで公開順位を保持する。明示並べ替えは当該所属に限定し、別所属の公開順位を変更しない。保存済み公開稿・プリセット・子項目・タグは移動のみでは変更しない。

本TCEのcutは公開稿のある設定の合法な移動（旧公開先と移動先は異なる）、移動先に有効な同種項目があり最大順序がPostgreSQL INTEGER上限未満の場合。状態は対象と指定済み移動先を基準に読む。移動先最大は対象を除く下書き・保持公開版の予約済み順序の最大であり、後続の追加/移動に影響する。数値の末尾採番は#217で採用した規則を再利用する。未公開/空の移動先、再移動、上限時の扱い、明示並べ替えと公開による切替、実DBでの永続化は別断面・追加回帰を要し、このTCE単体をA-BE08全体の完了としない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.node.move-order.pi |

## 仕様状態
| ID | Domain |
| --- | --- |
| 状態.下書き順序 | 整数[0..2147483647] |
| 状態.公開順序 | 整数[0..2147483647] |
| 状態.移動先最大 | 整数[0..2147483646] |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 設定所属移動 | eternalia.node.move-order.pi/move |
