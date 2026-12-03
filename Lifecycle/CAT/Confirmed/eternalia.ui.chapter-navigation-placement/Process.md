---
cat_version: '0.3'
kind: process
id: eternalia.ui.chapter-navigation-placement
status: confirmed
process: eternalia.ui.chapter-navigation-placement
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.chapter-navigation-placement.pi", "eternalia.ui.chapter-navigation-placement.tce"]
base_revision: 2b94d6f60dc97db6b378a24f5577d1d5ee1c3af9
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: eternalia.ui.chapter-navigation-placement

320 R09およびReaderNavigation/PageControls、420 A-RD08/U11、400 R-10に基づく章末の前章・目次・次章の境界配置。前後章はシリーズ内の実効公開順の隣接章、目次は所属部の正規目次であり、境界では存在しない前後章のリンクを表示しない。他のリンクを空いた領域へ移動させない。幅が同じ画面で、前章は左、目次は中央、次章は右の役割領域を維持する。リンクの有無によって残るリンクの相対的な水平方向位置・幅が変動しない。長い題名は折り返し、操作面の視認・キーボード操作を維持する。本文ページバーは別責務で、現在ページ・公開判定・章順序・所属判定・正規ルート生成を変更しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.chapter-navigation-placement.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 章境界配置確認 | eternalia.ui.chapter-navigation-placement.pi/chapter-placement |

入力は表示幅（CSS px）。観測は実効公開章が3件のシリーズの先頭・中間・末尾、及び公開章が1件のシリーズ。前後のリンク有無と行先を独立した既知の公開順・ID・所属から照合する。実DOMのリンクのx座標をnav左端からの相対値にし、同幅の画面内で役割ごとの左端と幅を比較する（描画丸め1 CSS pxを許容）。前章・次章は両方存在する中間で左・右、目次は中央。存在しないリンクに代用のリンクや操作を置かない。本文長が変わった場合のページ全体の絶対y座標の不変を要求するものではない。モバイル/PCのレイアウトやCSS実装方式は固定しない。
