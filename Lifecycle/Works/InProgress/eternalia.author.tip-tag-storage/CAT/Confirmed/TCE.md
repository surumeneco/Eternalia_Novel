---
cat_version: '0.3'
kind: tce
id: eternalia.author.tip-tag-storage.tce
status: confirmed
process: eternalia.author.tip-tag-storage
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tip-tag-storage.pi"]
base_revision: 7158816b07e440432b1490359ab86dc45bcb886a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 設定の作成・更新とタグID列の保持

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| storage | 設定タグ保存 | `入力.操作 == "保存"` | 1 | `出力.作成順 = 真; 出力.更新順 = 真; 出力.重複拒否 = 真; 出力.形式拒否 = 真` | CM-12/ST-04/AC-48 |
