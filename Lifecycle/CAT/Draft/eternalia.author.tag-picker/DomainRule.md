---
cat_version: '0.3'
kind: domain-rule
id: eternalia.author.tag-picker.rules
status: draft
process: eternalia.author.tag-picker
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
refs: []
base_revision: 21804af5bcddc7aa183fc02ccdb5b67b5cd11e10
semantic_contract: markdown-v2
language: ja
---
# Domain Rule: タグIDの非同一性

## 定義
| ID | 引数 | 式 | 結果Domain |
| --- | --- | --- | --- |
| DifferentTag | x: 文字列, y: 文字列 | `x != y` | 真偽 |
