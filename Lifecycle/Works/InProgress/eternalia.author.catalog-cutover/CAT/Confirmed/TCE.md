---
cat_version: '0.3'
kind: tce
id: eternalia.author.catalog-cutover.tce
status: confirmed
process: eternalia.author.catalog-cutover
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: ["eternalia.author.catalog-cutover.pi"]
base_revision: 6a6ae67b56ae088a35de88f6a4271ef959a7f06a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# TCE: 初回リリース用の所属契約

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| cutover | 所属契約確認 | `入力.対象断面 == "所属契約"` | 1 | `出力.DB所属必須 = 真; 出力.未所属操作拒否 = 真; 出力.旧API廃止 = 真; 出力.系列契約維持 = 真; 出力.全体区分維持 = 真` | CM-02/12/13、300/310、12/09初回リリース判断 |
