---
kind: tce
id: eternalia.author.catalog-ui-cutover.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.catalog-ui-cutover
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: c5f32877cbcf16e07487ed1861fa7d7568243f9d
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.catalog-ui-cutover.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 所属必須管理経路の契約

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| cutover | 管理経路確認 | `入力.対象断面 == "系列別切替"` | 1 | `出力.旧経路廃止 = 真; 出力.正規入口 = 真; 出力.系列別管理 = 真; 出力.匿名保護 = 真` | CM-02/12/13、U23/U27、A-MT08、A-IA07 |
