---
cat_version: '0.3'
kind: tce
id: eternalia.author.language-profile.tce
status: confirmed
process: eternalia.author.language-profile
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
refs: ["eternalia.author.language-profile.pi"]
base_revision: f77c028a70a569d76a308f6ad3a2562c80066acc
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 言語プロフィールの観測断面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| profile | 検証 | `入力.条件 == "言語プロフィール"` | 1 | `出力.作成入力保存 = 真; 出力.編集入力保存 = 真; 出力.取消保護 = 真; 出力.公開投影 = 真; 出力.読者表示 = 真; 出力.文法一覧 = 真` | LG-01/PB/230 §3.1/3.2/320 E09/R14/R16 |
