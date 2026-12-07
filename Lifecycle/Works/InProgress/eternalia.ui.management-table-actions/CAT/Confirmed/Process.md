---
kind: process
id: eternalia.ui.management-table-actions
cat_version: '0.3'
status: confirmed
process: eternalia.ui.management-table-actions
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 3463789871854df513f128921822c221308f2f07
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.management-table-actions.pi","eternalia.ui.management-table-actions.tce"]
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# Process: 管理表と同役割操作面

220 U01/U02③④/U07、320 §2.2/2.4、420 A-DS03/04/06/A-GR07の採用済み方向性に従う。12種類の管理一覧・公開管理・3種類のマスタ画面のネイティブ表で列見出し、セル余白、区切り、行の対応を同じ役割として統一する。狭幅では表のコンテナ内だけ横方向にスクロールでき、名前付き領域をキーボードで操作できる。固有列、実効状態、選択、確定所属、名前、操作・入力状態は変更しない。管理グリッドと読者ページの作者用作成入口・メモ追加入口は既存の主操作面を使い、編集入口は副次操作面とする。行内の編集先リンクはリンク、マスタの保存・削除は独立操作として保持する。入力面・本文・ナビの固有役割は維持。色だけで操作意味を区別しない。具体的な12pxセル余白、見出し境界、ボタンの44px以上の操作面、背景/アウトラインは既存トークンを用いる実装判断（全画面の視覚受入とは別）。DADS表とボタンの利用契約を参照。API/DB・認可・操作イベント・ルート変更なし。PIは限定した実ブラウザ観測の分類であり全Interface/Capabilityの証明を主張しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.management-table-actions.pi |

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
| 管理表閲覧 | eternalia.ui.management-table-actions.pi/open |
