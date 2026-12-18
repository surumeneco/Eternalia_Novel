---
kind: tce
id: eternalia.ui.success-feedback.tce
cat_version: '0.3'
status: confirmed
process: eternalia.ui.success-feedback
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 1b478d47b6fd287133205dc35ba7e489848da999
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.success-feedback.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 操作結果の表示

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| feedback.success | 作者操作結果 | `入力.断面 == "作者操作結果"` | 1 | `出力.成功通知の共通外観 = 真; 出力.成功内容の実操作一致 = 真; 出力.未確認と成功の分離 = 真` | 220、320 状態・通知、420 A-DS08 |
