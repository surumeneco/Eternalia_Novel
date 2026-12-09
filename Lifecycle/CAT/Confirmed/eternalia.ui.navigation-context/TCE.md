---
cat_version: '0.3'
kind: tce
id: eternalia.ui.navigation-context.tce
status: confirmed
process: eternalia.ui.navigation-context
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.navigation-context.pi"]
base_revision: e0eacd301802f3d4a94b1abe499bf43426b468da
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: eternalia.ui.navigation-context.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| context.open | 文脈表示 | `真` | 1 | `出力.PCログイン = 真; 出力.携帯ログイン = 真; 出力.管理経路 = 真; 出力.公開経路 = 真; 出力.匿名管理非表示 = 真` | 200 §6、230 §3、320 §2、420 A-IA01/09・U08 |
