---
kind: process
id: eternalia.author.chapter-preview
cat_version: '0.3'
status: confirmed
process: eternalia.author.chapter-preview
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: fa4d70b3a2cbe7a1a2a46a9eff2d06be368cae1e
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.chapter-preview.pi", "eternalia.author.chapter-preview.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 章の独立下書きプレビューと編集復帰

WR-06/CM-06、200 章編集・本文プレビュー、230 章ページ編集、320 E04/E05、400 AC-03/81/R-06、A-ED06。正規章編集から独立した本文プレビューURLへ遷移する。編集中の未保存タイトル・ページ配列をプレビューし、未保存入力であることを明示する。直接URLへの訪問は保存済み下書きのみを取得し、その版を明示する。読者と同じ本文・ルビ・ページ描画を用いる。プレビューから元の章編集に戻る際は未保存入力と編集ページを保持し、競合を解消した扱いにせず、元の改訂保護を維持する。プレビューは保存/公開操作ではなく、既存の自動保存とは分離する。対象は作者認可済みの同一シリーズの章に限り、他系列・不正対象の内容を表示しない。正規章編集で同一目的の末尾プレビューを重複表示しない。旧Studioの既存操作は移行途上のため維持する。実装観測は隔離DBに作る実章・実HTTP/SSR/Chromiumの往復、競合保持、独立タブの直接訪問、他系列URL。全入力・全遷移の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.chapter-preview.pi |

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
| 確認 | eternalia.author.chapter-preview.pi/preview |
