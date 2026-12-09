---
kind: tce
id: eternalia.author.word-class-guidance.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.word-class-guidance
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 497e328a1aa4df28615f881059c70af6312483a6
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.word-class-guidance.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 品詞案内の情報単位

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| guidance | 品詞案内観測 | `入力.断面 == "品詞未登録と登録済み"` | 1 | `出力.案内一箇所 = 真; 出力.管理導線 = 真; 出力.必須制約維持 = 真; 出力.未保存保護 = 真; 出力.登録済み選択維持 = 真` | 320 §4.2/§5、E10、LG-11、A-CW03 |
