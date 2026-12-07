---
kind: tce
id: eternalia.dictionary.collection-limit-feedback.tce
cat_version: '0.3'
status: confirmed
process: eternalia.dictionary.collection-limit-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: ff06f1e22fe536b9ef8b5d57e0f3461769ba69a9
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.dictionary.collection-limit-feedback.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 上限到達と解除

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| limit | 上限表示確認 | `入力.対象断面 == "四集合の上限と解除"` | 1 | `出力.文字上限 = 真; 出力.品詞上限 = 真; 出力.意味上限 = 真; 出力.語源上限 = 真; 出力.他の集合と保存済み入力を保持 = 真` | 320 RepeatCollection/§4.2.1/§5、A-CW05、LG-02/05/06/11 |
