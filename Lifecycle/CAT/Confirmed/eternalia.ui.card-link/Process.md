---
cat_version: '0.3'
kind: process
id: eternalia.ui.card-link
status: confirmed
process: eternalia.ui.card-link
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.card-link.pi", "eternalia.ui.card-link.tce"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: eternalia.ui.card-link

100 UX-01/02/06、220 §1.1、230 §3/6、320 CardLink/R04/R05、420 A-DS01/A-RD03/A-X11、400 R-04/05/10に基づく単一遷移のカード選択。対象が実効公開中で名称と概要が表示された設定一覧の単一操作項目において、名称・概要・カード内部余白のいずれから操作しても当該対象の正規詳細へ遷移する。リンクを入れ子にせず一つの操作対象として提供する。対象を選ぶ条件・公開可否・所属・取得・正規経路生成は既存の領域責務に残す。複数の独立した操作を含む一覧や情報のみの面は適用外。同じ意味の系列入口を共通部品へ接続し、Bootstrapの必要な部分を採用し、旧ブランド、テキストフォント非指定、BI、形状の不変と均等余白を維持する。具体的なCSSやコンポーネント名・レイアウト方式は規範の振る舞いではない。領域Rule・表示状態・フォーカス・SSRと各画面幅は追加の実DOM/回帰試験で評価する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.card-link.pi |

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
| カード選択 | eternalia.ui.card-link.pi/select-card |

入力は表示された単一対象のカード内操作位置。結果は選択対象の正規詳細への到達、他対象への遷移、移動なしの区別。期待対象は事前に成立した対象の所属とIDから独立に定める。出力.単一操作面は名称・概要を含む一つのリンクが存在し、内部に別の操作が存在しないことを実DOMから観測する。余白はリンクの外側ではなくカード面の内側。全位置に同一の規範を適用する。
