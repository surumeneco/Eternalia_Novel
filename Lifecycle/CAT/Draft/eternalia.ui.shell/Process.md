---
cat_version: '0.3'
kind: process
id: eternalia.ui.shell
status: draft
process: eternalia.ui.shell
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/165
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
refs: ["eternalia.ui.shell.pi", "eternalia.ui.shell.tce", "eternalia.ui.shell.relations"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
---

# Process: eternalia.ui.shell

アプリケーション共通画面の左右モバイルメニューに対する利用者境界。開閉状態、操作可能な範囲、フォーカスの遷移と観測できるヘッダー寸法を区別する。

本DraftはW07の採用済み差分を再配置する。全機能をこの部分仕様だけで閉包したとは扱わない。相手は実際の利用者という外部Processであり、検証用の論理サービスを捏造しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.shell.pi |

## 仕様状態
| ID | Domain |
| --- | --- |
| 状態.展開 | enum{閉,主,副} |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |
| 観測.狭い画面 | レスポンシブ狭幅条件（利用者の入力ではない） | boolean | メニュー起点操作 |
| 観測.起点可視 | 開いたパネルの対応起点がフォーカス復帰可能 | boolean | メニュー閉鎖 |
| 観測.焦点位置 | 実DOMの開始焦点の所属 | enum{起点,パネル内,領域外} | フォーカス移動 |
| 観測.起点ID | 展開中のパネルに対応する実操作起点の同一性 | string | フォーカス移動 |
| 観測.前方列 | 開始焦点より前にあるパネル内操作対象の実順序列（領域外ならパネル内全列、起点なら空列） | sequence<string> | フォーカス移動 |
| 観測.後方列 | 開始焦点より後にあるパネル内操作対象の実順序列（起点ならパネル内全列、領域外なら空列） | sequence<string> | フォーカス移動 |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| メニュー起点操作 | eternalia.ui.shell.pi/toggle |
| メニュー閉鎖 | eternalia.ui.shell.pi/close |
| フォーカス移動 | eternalia.ui.shell.pi/focus-move |
| 画面遷移 | 画面遷移の成立（アプリケーション内の観測可能イベント） |
| 狭幅条件解除 | レスポンシブ狭幅条件の変化 |
| 言語選択起点 | 表示言語選択の起点操作（既存の言語選択UIへの移行） |

## 適用範囲

状態.展開はモバイルのオーバーレイの開閉状態であって、デスクトップの常設ナビゲーションの可視性ではない。開いている領域から対応する左右の起点が一意に定まるため、起点IDを入力や別状態にしない。利用者に提示されるフォーカス領域はPIの観測可能な値であり、テストの合否や外部APIの返値ではない。実対象IDへの循環移動はTCEに置く。観測列・添字の実DOMとの対応、背景遮断・ヘッダー寸法はDomainSpecで検査する。特定のDOMタグ・セレクター・画面幅の閾値を新規要求しない。

メニュー閉鎖・フォーカス移動は共通メニューが受理したイベントを指す。より優先されるダイアログや消費済みキーイベントの処理はその境界の責務。画面遷移・狭幅条件解除は実際の状態変化に由来する。閉じているときの一般的なTab移動やEsc等の別機能の振る舞いは本Processが強制しない。

このDraftは開閉・背景操作・フォーカス領域を機械式として定義し、実対象の循環は起点と、開始焦点で分割した実DOM順序列の前後を用いる。空列はパネル内対象なし、または対応方向に対象なしを表す。起点は列から分離されるため循環列が空である場合を捏造しない。前後の列は開始断面の観測であり、移動後の対象を取得して期待値にするものではない。実DOMとの対応と寸法は領域別仕様として保持する。閉状態ではフォーカス移動の観測値は使用しない。領域別規則の検証をTCEの検証で代用しない。Confirmed化・正式Gateは未完了。
