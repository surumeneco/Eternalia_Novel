---
cat_version: '0.3'
kind: process
id: eternalia.ui.series-management-context
status: confirmed
process: eternalia.ui.series-management-context
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.series-management-context.pi", "eternalia.ui.series-management-context.tce"]
base_revision: 78fa46f431dd3e9fc140dee3b134991fc49e272a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.ui.series-management-context

100 CM-01・UX-04/07、200 管理階層、230 §3/6、320 §2.4/A03、420 A-IA02/03・A-DS07に基づく、認証済み作者による実在するシリーズ別管理ホームの閲覧。URLが指定するシリーズの作者用保存済み名称を当該ページの主見出しとし、ホーム→管理ホーム→シリーズ管理→当該シリーズのパンくずを順に表示する。現在位置は非リンク、各祖先はその正規ページへのリンク。シリーズ自身の設定を編集する導線は同一シリーズの正規編集画面だけに対応し、主見出しに隣接するページ操作として主内容の前に置く。名称が長い場合にも画面の可用幅内で折り返し、名称を欠落させない。下書き名称は認証済み作者に限る。認証、データ取得、所属・公開の判定と管理領域自体の機能は別責務であり、未認証・不在・読込失敗時は既存の認証／エラー契約を維持する。

以下は認証済み、対象が実在し取得が正常に完了した断面の規範。対象名は固定文字列でなく選択対象の保存済み名称で判定する。PI出力は実際に表示された名称、パンくずの順序・リンクの目的地、主操作の目的地に基づく意味分類である。長名の折返しは実ブラウザの狭幅・広幅における追加検証で扱う。共通部品への移行は実装上の構成であり、他画面の仕様を本Workの合格だけで証明しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.series-management-context.pi |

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
| 管理ページ表示 | eternalia.ui.series-management-context.pi/open-series |
