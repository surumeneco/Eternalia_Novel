---
kind: tce
id: eternalia.author.republication.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.republication
source_refs:
  - https://drive.google.com/file/d/1YgJaY4gQQ5Stla9sdS5F05P-LMUTbZr_/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 2aba3bc070ace13752e3332c2b7f6b45a8536843
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.republication.pi"]
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 再公開と日時変更の分離

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| reopen | 再公開 | `入力.条件 == "非公開から公開"` | 1 | `出力.保存済み版の再公開 = 真; 出力.予約版固定 = 真; 出力.日時変更のみ = 真; 出力.子孫と別対象不変 = 真; 出力.公開版なしと競合拒否 = 真; 出力.所属反映 = 真` | PB-18/05/10/12、215 §3、320 §4.3 |
