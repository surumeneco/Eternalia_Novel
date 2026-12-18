---
kind: tce
id: eternalia.ui.dialog-target-layout.tce
cat_version: '0.3'
status: confirmed
process: eternalia.ui.dialog-target-layout
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: bd6650a4ac142cef8f0345939e609fbe397bd2af
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.dialog-target-layout.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 多件確認の表示と取消

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| dialog.layout | 多件確認 | `入力.断面 == "多件確認"` | 1 | `出力.件数と操作の可視性 = 真; 出力.一覧の独立スクロール = 真; 出力.取消時選択と状態保持 = 真` | 320 §4.3、420 A-DS10/13 |
