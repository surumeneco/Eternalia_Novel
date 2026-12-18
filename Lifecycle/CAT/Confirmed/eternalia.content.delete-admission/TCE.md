---
cat_version: '0.3'
kind: tce
id: eternalia.content.delete-admission.tce
status: confirmed
process: eternalia.content.delete-admission
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.content.delete-admission.pi"]
base_revision: dc6d2730f048e2cb1938f65c8f7ec57142ec45eb
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# TCE: eternalia.content.delete-admission.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| delete.admission | 削除条件検証 | `真` | 1 | `出力.未公開削除 = 真; 出力.自身非公開削除 = 真; 出力.削除済子許容 = 真; 出力.削除済参照許容 = 真; 出力.有効依存拒否 = 真; 出力.公開予約祖先遮断拒否 = 真; 出力.監査保持 = 真; 出力.競合拒否 = 真` | CM-10・AC-76・A-BE07 |
