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

UX-05、AC-87、R-03、420 A-X05。本文を翻訳せず表示言語を切り替える。表示言語の保存は既存の回帰検査で照合する。

言語一覧が展開された状態から開始する。明示的な選択だけで言語を変更し、外側クリック、取消、画面遷移、左右のメニューへの切替では現在の言語を残す。画面遷移や外側の通常操作を妨げない。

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
| 言語メニュー操作 | eternalia.ui.locale-dropdown.pi/choose |
