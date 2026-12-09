---
kind: process
id: eternalia.author.canonical-order
cat_version: '0.3'
status: confirmed
process: eternalia.author.canonical-order
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 6a0af6ad5c7c8406ed01e974c7a81473ef3d9e45
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.canonical-order.pi", "eternalia.author.canonical-order.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 管理一覧から所属固定の並べ替え

WR-03、200 作品構造ビュー/管理導線、230 管理対象の所属内、320 E16、400 AC-02/R-06、A-IA05。作者が正規の管理一覧で並べ替え対象の親・種別を確定した後、同じ系列・親・種別の全兄弟を独立画面で表示し、再選択を要求しない。シリーズ自身は全シリーズの兄弟集合、編・部・章、カテゴリ・設定項目、言語・文法、年代区分・出来事は該当親内。単語は作者指定文字順のスペル昇順固定であり手動順にしない。設定自身の手動順は230で要求外（既存旧経路の動作は本Workで廃止しない）。順序の未反映変更を保持し、明示的な反映前に対象親・種別と順序、公開順へ影響する場合はその意味を示す。取消・離脱拒否は入力を保持し、明示的な反映では同親同種の全IDと改訂番号を送信、競合時は無断上書きせず保持する。反映成功を再取得で確認、対象外の資料・本文・公開内容は変更しない。従来の明示的な並べ替えによる公開順反映を維持。正規一覧へ戻る。URL直訪問で他系列・誤種別/親・非作者を拒否する。旧Studioへの導線は正規系列ホームから除くが、旧Studio自体の動作は移行完了まで維持。観測は隔離DB・実HTTP・実Chromiumの固定兄弟集合で、全入力の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.canonical-order.pi |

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
| 並べ替え | eternalia.author.canonical-order.pi/reorder |
