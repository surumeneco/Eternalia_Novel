---
kind: tce
id: eternalia.author.structured-field-validation.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.structured-field-validation
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: e85d22391e7a54ed317a3675836af07fc6cea515
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.structured-field-validation.pi"]
decision_ref: https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
---
# TCE: 構造化入力の拒否・訂正

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | ---: | --- | --- |
| fields | 入力検証 | `入力.断面 == "言語と語源編集"` | 1 | `出力.欄別修正案内 = 真; 出力.不正時送信なし = 真; 出力.入力保持 = 真; 出力.訂正後保存 = 真; 出力.公開版維持 = 真` | LG-02/05/06/11、320 §5、400 R-13、A-ED07 |
