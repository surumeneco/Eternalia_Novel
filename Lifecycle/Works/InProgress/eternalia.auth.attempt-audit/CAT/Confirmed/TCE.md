---
kind: tce
id: eternalia.auth.attempt-audit.tce
cat_version: '0.3'
status: confirmed
process: eternalia.auth.attempt-audit
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
base_revision: cfb628dc02e0ce9671d00ccc97003bcffabdae7a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.auth.attempt-audit.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 認証成否と最小監査記録

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| audit.attempts | 認証試行 | `入力.断面 == "認証七試行"` | 1 | `出力.認証動作維持 = 真; 出力.記録件数 = 7; 出力.相関と最小記録 = 真; 出力.秘密値非記録 = 真` | AU-05、230 §5、R-12 |
