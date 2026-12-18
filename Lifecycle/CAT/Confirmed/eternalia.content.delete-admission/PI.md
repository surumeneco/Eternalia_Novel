---
cat_version: '0.3'
kind: pi
id: eternalia.content.delete-admission.pi
status: confirmed
process: eternalia.content.delete-admission
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: []
base_revision: dc6d2730f048e2cb1938f65c8f7ec57142ec45eb
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# PI: eternalia.content.delete-admission.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.未公開削除 | 送信 | 真偽 | 必須 |
| 出力.自身非公開削除 | 送信 | 真偽 | 必須 |
| 出力.削除済子許容 | 送信 | 真偽 | 必須 |
| 出力.削除済参照許容 | 送信 | 真偽 | 必須 |
| 出力.有効依存拒否 | 送信 | 真偽 | 必須 |
| 出力.公開予約祖先遮断拒否 | 送信 | 真偽 | 必須 |
| 出力.監査保持 | 送信 | 真偽 | 必須 |
| 出力.競合拒否 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| check | 受付 | 削除条件検証 |

## 制約
| 式 |
| --- |
