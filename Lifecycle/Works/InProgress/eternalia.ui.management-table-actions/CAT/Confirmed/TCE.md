---
kind: tce
id: eternalia.ui.management-table-actions.tce
cat_version: '0.3'
status: confirmed
process: eternalia.ui.management-table-actions
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 3463789871854df513f128921822c221308f2f07
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.management-table-actions.pi"]
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# TCE: 管理表と操作面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| table.actions | 管理表閲覧 | `入力.断面 == "管理表"` | 1 | `出力.表の外観統一 = 真; 出力.表内スクロールと操作 = 真; 出力.追加操作面統一 = 真; 出力.操作階層と状態 = 真; 出力.対象と入力維持 = 真` | 220 U02、320 §2.4、420 A-DS03/04/06/A-GR07 |
