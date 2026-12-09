---
kind: process
id: eternalia.author.admin-chapter-preview-read
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-chapter-preview-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 67bb3e38624547627435aace0a38300a1a5e60a5
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-chapter-preview-read.pi","eternalia.author.admin-chapter-preview-read.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 作者章プレビューの限定取得

230 §5・310・420 A-BE01および既存A-ED06の部分Work。正規シリーズ/章のプレビューは作者認可・有効なseries→volume→part→chapter所属を検証し、対象章の保存済み下書き名称・本文・ページ配列のみを返す。公開版、他資料、他系列、編集用詳細を返さない。不存在・論理削除・異種ID・誤所属を同一の空結果とし、匿名/非作者の取得を拒否する。直接アクセスは保存済み下書き、編集中の同一章への遷移は既存ローカル入力を優先、編集中の復帰・改訂競合保護・読取専用・失敗時再取得を保持。APIパス・SQL列投影は既決方向に対する実装判断。DB schema/書込/読者API/編集経路は不変。PIは実HTTP/ブラウザ試験断面であり製品Interface/Capability完全証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.admin-chapter-preview-read.pi |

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
| 章取得 | eternalia.author.admin-chapter-preview-read.pi/observe |
