---
kind: tce
id: eternalia.ui.confirmation-dialog-context.tce
cat_version: '0.3'
status: confirmed
process: eternalia.ui.confirmation-dialog-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 3463789871854df513f128921822c221308f2f07
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.confirmation-dialog-context.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 確認ダイアログ

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| dialog.context | 確認操作 | `入力.断面 == "確認"` | 1 | `出力.安全初期フォーカス = 真; 出力.取消復帰 = 真; 出力.削除対象と確定動詞 = 真; 出力.行破棄対象 = 真; 出力.連続確認 = 真; 出力.入力と永続状態維持 = 真; 出力.狭幅到達性 = 真` | 320 §2.4/5、220 U18、420 A-DS10/13 |
