---
cat_version: '0.3'
kind: process
id: eternalia.ui.recent-status
status: confirmed
process: eternalia.ui.recent-status
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.ui.recent-status.pi", "eternalia.ui.recent-status.tce"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# Process: eternalia.ui.recent-status

420 A-X02 / U10、320 §2.4、100 CM-09/PB-06のうち、閲覧者がページを再表示して新着情報を再取得した際の取得中と取得失敗の表示区別を対象とする。これは新着一覧全体の閉包ではない。正常0件と失敗を混同せず、取得中も0件と断定しない。既存の公開情報のみの一覧・正常0件・正規リンクを保持する。更新日時や所属の追加投影は別の契約とする。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.recent-status.pi |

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
| 再取得失敗 | eternalia.ui.recent-status.pi/reload-failure |

## 適用範囲

起点は閲覧ページの再表示を契機とした新着取得が失敗応答で終わる一連の操作。出力は当該取得が未完了である期間の表示と、失敗が確定した後の表示を区別する。同一実行の実DOMを観測する。出力値は認識できる表示種別であり、試験の合否や期待値ではない。正常完了の結果、更新内容の投影、既存リンク、モバイルメニューの操作は既存規範と回帰で保持する。
