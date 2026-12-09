---
cat_version: '0.3'
kind: tce
id: eternalia.content.http-capacity.tce
status: confirmed
process: eternalia.content.http-capacity
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.content.http-capacity.pi"]
base_revision: 3bcf068230c35021db70e9a8bb7966184f8c33cb
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# TCE: 最大本文を損失なく保存する

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| capacity.chapter | 最大本文保存 | `真` | 1 | `出力.保存保持 = 真; 出力.公開稿維持 = 真` | A-BE05 / R-08 |
