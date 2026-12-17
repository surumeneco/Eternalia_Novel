---
kind: process
id: eternalia.author.admin-grid-projection
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-grid-projection
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 614cb388681ae7d87466a765f51fefc196b16df6
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-grid-projection.pi","eternalia.author.admin-grid-projection.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 作者管理グリッドの限定取得

230 §5（方向性承認済）・310・420 A-BE01の部分Work。12種の管理一覧は対象シリーズの対象種別・必要祖先、カテゴリ件数用の設定のみ取得し、表示・検索・公開状態・親選択・文字順に必要な項目を投影する。シリーズ一覧はルートシリーズのみ。公開版は名称・親・日時等の状態判定用メタデータのみ。章ページ・無関係な本文/公開本文・他シリーズ・不要種別を返さない。単語の従来の本文fallback検索、意味/品詞/文字順に必要な構造化項目を維持。下書きと公開版所属、作者認可、論理削除、失敗/再取得、権威時刻、順序、表示と作成リンクを保持。APIパス・SQL投影・必要種別集合は採用済方向性に対する実装判断。個別編集・公開管理・書込・読者APIの取得経路とDB schemaは不変。本PIは試験断面の観測契約であり実製品Interface/Capabilityの完全証明ではない。

作者の一覧取得では、指定した一覧の行、必要な祖先、件数の算出に必要な資料だけが対象。ここでは章一覧の行と範囲の誤りを区別する。12種の投影、列、表示順、移動後の公開所属は実接続検査で別に照合する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.admin-grid-projection.pi |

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
| 一覧取得 | eternalia.author.admin-grid-projection.pi/read |
