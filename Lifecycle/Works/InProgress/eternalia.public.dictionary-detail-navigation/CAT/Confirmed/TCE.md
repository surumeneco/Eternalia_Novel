---
kind: tce
id: eternalia.public.dictionary-detail-navigation.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.dictionary-detail-navigation
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 486b779f8fee8ef767abf00cbcd628d66329fee8
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.dictionary-detail-navigation.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 辞書詳細と文法の正規往復

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| navigation | 辞書詳細観測 | `入力.断面 == "文法言語往復"` | 1 | `出力.単語一覧導線 = 真; 出力.文法復帰導線 = 真; 出力.言語文脈本文保持 = 真; 出力.公開境界保持 = 真; 出力.章目次維持 = 真` | 320 R16/R17/R09 |
