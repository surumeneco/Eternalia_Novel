---
kind: tce
id: eternalia.author.chapter-save-feedback.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.chapter-save-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 79d4bb7ff2db8c06eff8542c2a084fa0953727dc
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.chapter-save-feedback.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 保存結果と公開状態の情報単位

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| feedback | 保存通知観測 | `入力.断面 == "手動自動保存"` | 1 | `出力.手動保存単一通知 = 真; 出力.自動保存単一通知 = 真; 出力.自動保存時刻 = 真; 出力.公開説明一箇所 = 真; 出力.公開版不変 = 真; 出力.通信断保持復旧 = 真` | 320 §2/4.3/5、E04、A-CW03、R-13 |
