---
kind: process
id: eternalia.ui.success-feedback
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
refs: ["eternalia.ui.success-feedback.pi","eternalia.ui.success-feedback.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 作者操作の成功通知

220の同役割表示の統一・保存結果認識、320 §2.1/状態表示・日常保存を全ページバナーにしない・結果未確認を成功扱いしない、420 A-DS08。編集保存・メモ保存・区分追加・公開・順序反映の実際に成功した操作の通知を、同じ役割の色・文字・余白・role=statusで、対象操作の文脈内に表示する。色だけで結果を伝えず操作固有の既存文言を維持する。320pxとPCで横方向に収まること。通信失敗で結果未確認の場合は既存エラーを表示し成功通知にしない。既存の成功色を共通CSSへ移す実装判断。バナー・新規状態/通知サービス・API/DB変更は行わない。公開管理の結果位置は対象一覧と一括操作の直前に維持。PIは限定された実ブラウザ観測で、全Interface/Capabilityの証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.success-feedback.pi |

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
| 作者操作結果 | eternalia.ui.success-feedback.pi/observe |
