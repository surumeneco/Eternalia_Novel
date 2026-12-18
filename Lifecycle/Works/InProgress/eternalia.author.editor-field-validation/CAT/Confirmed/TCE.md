---
kind: tce
id: eternalia.author.editor-field-validation.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-field-validation
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: fa047b8ac426441841648e16b938a342232656bf
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.editor-field-validation.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 項目別検証結果

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| fields | 検証 | `入力.条件 == "項目別検証"` | 1 | `出力.必須欄特定 = 真; 出力.整数欄特定 = 真; 出力.日時欄特定 = 真; 出力.入力保持 = 真; 出力.不正時書込なし = 真; 出力.修正後解除 = 真` | 320 §5/5.1、A-ED07 |
