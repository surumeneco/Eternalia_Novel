---
kind: process
id: eternalia.author.grid-scroll
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-scroll
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 9283f520169e2e6951f5c918462fc813aa415acc
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-scroll.pi", "eternalia.author.grid-scroll.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 管理一覧の横スクロール操作

320 §2 Table/Toolbar（横スクロール領域だけ、名前/操作へ到達）、220のキーボード・フォーカス検証、420 A-GR07に基づく。狭幅で表が横にあふれる場合、表を独立してキーボードで横移動し、非操作列を比較できる。スクロール領域の名前とフォーカスを識別でき、行の編集操作にTabで到達できる。ページ全体を横にあふれさせない。既存列、編集先、絞込、書込動作は変更しない。ここでの機械観測は固定の狭幅Vue/Chromium断面であり、全画面、実OSタッチ、スクリーンリーダー適合の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.grid-scroll.pi |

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
| 検証 | eternalia.author.grid-scroll.pi/operate |
