---
kind: process
id: eternalia.author.admin-publication-order-read
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-publication-order-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 35ea2d891909242c9e5d7c1f068f31b23a36bf8a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-publication-order-read.pi","eternalia.author.admin-publication-order-read.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 作者公開管理と並べ替えの限定取得

230 §5（方向性承認済）・310・420 A-BE01の部分Work。公開管理は対象シリーズ内の有効ノード全種の名称、所属、公開版所属・名称・時刻、公開指定・日時・改訂・順序を取得。並べ替えは指定種別と親の全兄弟および必要祖先のみ取得し、正規10種、シリーズのルート範囲、親種別・所属を検証する。両者とも本文・ページ・詳細項目・他シリーズの不要データを取得しない。作者認可・論理削除・改訂競合、公開版所属による実効公開判定、権威時刻、対象確認、保存後の再取得と不確実結果、既存の順序・フィルタと遷移を保持。APIパス・SQL投影は採用済方向性に対する実装判断。書込・個別編集・読者API・DB schemaは不変。PIは実HTTP/ブラウザ試験断面であり製品Interface/Capabilityの完全証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.admin-publication-order-read.pi |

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
| 管理取得 | eternalia.author.admin-publication-order-read.pi/observe |
