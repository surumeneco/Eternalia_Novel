---
kind: process
id: eternalia.author.batch-publication-language
cat_version: '0.3'
status: confirmed
process: eternalia.author.batch-publication-language
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: d2c425b9dc25d2098f4d794f65b66036780b1e6a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.batch-publication-language.pi", "eternalia.author.batch-publication-language.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 一括公開版反映の操作意味表示

320 §4.3/5、U26、PB-05/10/12/16/18、A-PB07、R-07。公開管理の保存済み下書き反映では、対象自身の設定・公開版の有無に応じた個別操作語を一括操作にも適用する。同じ操作のみならその操作語、混在するなら公開・反映の混在を示し、確定前に全対象の名称・所属・操作・公開日時への作用を識別できること。取消は選択・入力・永続状態を変更しない。成功結果は実行時点の各対象の操作語で示す。失敗/結果未確認を成功にしない。既存の公開設定変更・日時・下書き・祖先条件・API・DBの意味は変更しない。本Workの実ブラウザ固定断面は、初回公開、公開中の反映（予約日時保持）、非公開単語の反映を混在選択する。任意件数・全失敗の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.batch-publication-language.pi |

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
| 一括公開操作 | eternalia.author.batch-publication-language.pi/inspect |
