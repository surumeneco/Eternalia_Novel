---
kind: process
id: eternalia.ui.confirmation-dialog-context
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
refs: ["eternalia.ui.confirmation-dialog-context.pi","eternalia.ui.confirmation-dialog-context.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 確認ダイアログの対象・取消・確定

320 §2.2/2.4/4.3/5、220 U18、420 A-DS10/13/R-11。既存AppDialogHostと確認チャネルを使い、削除・未保存変更破棄・公開行日時破棄・マスタ行破棄・並べ替え等の確定時に、対象名と必要な所属・影響・具体的な確定動詞を示す。汎用の実行だけにしない。画面上の背後情報に依存せず識別する。初期focusは取消、安全なEscape/取消、閉鎖後に残る起点へ復帰し、連続する確認で古いclose通知が新しい確認を取り消さない。狭幅・多数対象ではダイアログ内で内容/取消/確定へ到達できる。確認取消で編集入力、公開選択・日時、永続データを変更しない。既存の公開対象表示と動詞、ネイティブdialog、認可、Revision、確認要否、操作意味、API/DBは維持する。明確な破壊的操作の明示文言と既存danger role適用、具体余白は実装判断。PIは限定実ブラウザ断面の分類。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.confirmation-dialog-context.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 確認操作 | eternalia.ui.confirmation-dialog-context.pi/open |
