---
cat_version: '0.3'
kind: process
id: eternalia.node.append-order
status: confirmed
process: eternalia.node.append-order
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.node.append-order.pi", "eternalia.node.append-order.tce"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# Process: eternalia.node.append-order

420 A-BE08（欠番・削除・移動後の安定順）のうち、新規作成時の欠番がある同種・同親の有効項目への末尾追加を対象とする。既存項目の順序・公開状態は変更しない。公開中の設定が下書き移動した場合は旧公開先の順序も維持する。採番可能な PostgreSQL INTEGER の範囲内で、使用中の最大順序値に1を加える。入力の最大順序値は有効な同種・同親項目の順序から導出し、公開済み設定の旧公開先も考慮する。本Workは最大順序値1以上で欠番のある作成境界を対象とし、空・密な列および移動・明示並べ替えの回帰は別途検証する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.node.append-order.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 欠番末尾追加 | eternalia.node.append-order.pi/append |
