---
cat_version: '0.3'
kind: tce
id: eternalia.author.canonical-form-context.tce
status: confirmed
process: eternalia.author.canonical-form-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.canonical-form-context.pi"]
base_revision: 02e281c151a03e4b0761727d716a749e01549388
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 正規フォーム固定種別・所属の受入断面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| context | 編集操作 | `入力.条件 == "全正規フォーム"` | 1 | `出力.種別表示適合 = 真; 出力.所属表示適合 = 真; 出力.書込みなし = 真` | U09/U20/E01〜E13/A-ED02/A-IA10 |
