---
cat_version: '0.3'
kind: process
id: eternalia.ui.locale-dropdown
status: confirmed
process: eternalia.ui.locale-dropdown
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.ui.locale-dropdown.pi", "eternalia.ui.locale-dropdown.tce"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# Process: eternalia.ui.locale-dropdown

UX-05、AC-87、R-03、420 A-X05のうち、展開中の言語選択ドロップダウンの外側クリック閉鎖を対象とする。既存の明示的な言語選択だけが表示言語を変更する。外側操作で言語を変えない。通常の言語選択、Escape、画面遷移、左右メニュー、表示言語の永続化および本文の非翻訳は既存仕様・回帰対象として保持する。本Workが言語選択全体の閉包を証明する意味ではない。PR #208の広いDraftのうち、採用済み要求に基づく外側閉鎖のみを先行する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.locale-dropdown.pi |

## 仕様状態
| ID | Domain |
| --- | --- |
| 状態.言語 | enum{ja,en} |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 展開中外側クリック | eternalia.ui.locale-dropdown.pi/dismiss-outside |

## 適用範囲

起点は言語アイコンとその選択肢領域を含まない箇所を、メニューが展開されている間にクリックした操作である。対象の通常操作を取り消さない。既に閉じたメニューに対するクリック、内部選択、Escapeと復帰はこの限定修正のTCE外であり回帰で維持する。出力.展開は実DOMの展開状態であって単なる内部変数ではない。テストは実UIで言語を選択し、展開を確認してから外側を操作する。DOMに追加の固定IDを要求しない。
