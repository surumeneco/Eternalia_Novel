---
kind: process
id: eternalia.ui.dialog-target-layout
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
refs: ["eternalia.ui.dialog-target-layout.pi","eternalia.ui.dialog-target-layout.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 多件確認ダイアログの対象一覧と操作

320 §4.3（確定した対象集合、件数、対象名・必要所属・操作内容、スクロールできる一覧と固定された件数・確定操作、取消時選択保持）、220 U18、420 A-DS10/13。既存のネイティブdialogと公開管理の一括確認を保持する。多数の対象を含む確認では対象一覧のみをスクロール可能にし、短い表示領域でも件数・操作内容と取消・確定操作が見えること。対象一覧をキーボードで末尾まで確認でき、同じ操作位置を維持する。Escapeで取消した場合、選択を保持し公開状態を変更しない。320 CSS pxの狭幅・短い表示領域とPCで同じ意味を観測する。具体レイアウトは既存部品内の実装判断であり、全実機の受入とは別。API・DB・公開操作・確定対象集合の意味は変更しない。PIは限定された実ブラウザ観測であり全Interface/Capabilityの証明を主張しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.dialog-target-layout.pi |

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
| 多件確認 | eternalia.ui.dialog-target-layout.pi/open |
