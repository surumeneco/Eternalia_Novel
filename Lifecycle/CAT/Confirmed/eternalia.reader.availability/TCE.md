---
cat_version: '0.3'
kind: tce
id: eternalia.reader.availability.tce
status: confirmed
process: eternalia.reader.availability
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.reader.availability.pi"]
base_revision: 18213ed7784434aa7b95c1263f9620577fcd4363
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: eternalia.reader.availability.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| context.open | 文脈表示 | `真` | 1 | `出力.一覧失敗説明 = 真; 出力.一覧空状態 = 真; 出力.一覧再試行 = 真; 出力.詳細通信区別 = 真; 出力.非公開不存在同一 = 真; 出力.非公開秘匿 = 真` | 320 R03/R04/R05/§5、420 A-RD01/06/07 |
