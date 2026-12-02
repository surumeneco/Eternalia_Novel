---
cat_version: '0.3'
kind: tce
id: eternalia.publication.jst-zero-second-normalization.tce
status: confirmed
process: eternalia.publication.jst-zero-second-normalization
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.publication.jst-zero-second-normalization.pi"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---

# TCE: eternalia.publication.jst-zero-second-normalization.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| jst.zero-second.accept | 秒ゼロ日時入力 | `真` | 1 | `出力.UTCミリ秒 = 入力.日時分 * 60000` | PB-05、230 §4、420 A-X17 |
