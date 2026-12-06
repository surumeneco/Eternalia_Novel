---
kind: tce
id: eternalia.author.visibility-actions.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.visibility-actions
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 327975517ef902c2f4059e2d44e6aafe4b306d6b
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.visibility-actions.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 公開設定変更の確定断面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| visibility | 公開設定操作 | `入力.対象断面 == "公開中と非公開と公開版なし"` | 1 | `出力.個別確認 = 真; 出力.取消保持 = 真; 出力.非公開版保持 = 真; 出力.再公開下書き反映 = 真; 出力.一括対象別確認 = 真; 出力.一括対象別結果 = 真; 出力.一括永続状態 = 真` | 320 §4.3/5、U26、PB-05/06/10/12/18、A-PB07、R-07 |
