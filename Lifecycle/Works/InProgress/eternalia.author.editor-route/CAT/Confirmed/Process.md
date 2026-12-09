---
kind: process
id: eternalia.author.editor-route
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: a4edcaf9ecfeb0c8bcb1943f2188e30f63a3ad71
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.editor-route.pi", "eternalia.author.editor-route.tce"]
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# Process: 正規個別編集・作成への一本化

230の旧経路除去方針、U09/U20、320 A01/E01〜E13、A-IA10/A-ED01/02。12種の正規個別編集・作成だけを提供し、ルートにより種別と親・シリーズが確定し再選択を要求しない。旧 /studio と旧query指定は廃止（旧URL互換不要）。未所属データの保護に必要な /studio/memos は今回対象外。認証済み作者のログアウト操作はShellに配置、未保存変更の離脱拒否時はログアウトしない。実行成功時に当該セッションを失効、原稿復旧・プレビューハンドオフ等の作者専用端末状態を消去し、匿名閲覧・独立セッションを維持する。匿名・誤種別・異系列を拒否する。閲覧だけでデータを変更しない。既存保存・作成・下書き・公開・復旧・重複単語・論理削除の契約は不変。観測は使い捨てDBの固定断面であり全入力の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.editor-route.pi |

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
| 経路確認 | eternalia.author.editor-route.pi/inspect |
