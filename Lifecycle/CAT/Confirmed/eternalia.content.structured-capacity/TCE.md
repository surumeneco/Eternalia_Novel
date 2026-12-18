---
cat_version: '0.3'
kind: tce
id: eternalia.content.structured-capacity.tce
status: confirmed
process: eternalia.content.structured-capacity
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.content.structured-capacity.pi"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# TCE: 構造化入力が保持される

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| capacity.characters | 最大入力登録 | `入力.種類 == "characters"` | 1 | `出力.作成保持 = 真; 出力.編集保持 = 真` | A-BE04 / R-08 |
| capacity.wordclasses | 最大入力登録 | `入力.種類 == "wordClasses"` | 1 | `出力.作成保持 = 真; 出力.編集保持 = 真` | A-BE04 / R-08 |
| capacity.meanings | 最大入力登録 | `入力.種類 == "meanings"` | 1 | `出力.作成保持 = 真; 出力.編集保持 = 真` | A-BE04 / R-08 |
| capacity.presets | 最大入力登録 | `入力.種類 == "presets"` | 1 | `出力.作成保持 = 真; 出力.編集保持 = 真` | A-BE04 / R-08 |
