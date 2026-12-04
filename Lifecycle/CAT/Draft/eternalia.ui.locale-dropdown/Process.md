---
cat_version: '0.3'
kind: process
id: eternalia.ui.locale-dropdown
status: draft
process: eternalia.ui.locale-dropdown
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/961d291f493df219ac36cf88108d302d680c51ef/apps/web/app/layouts/default.vue
refs: ["eternalia.ui.locale-dropdown.pi", "eternalia.ui.locale-dropdown.tce"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
---

# Process: eternalia.ui.locale-dropdown

100 UX-05・200 §6.3・400 R03・420 A-X05の言語選択ドロップダウン。共通Shell内の言語選択境界に限定する。言語アイコンで選択肢を開き、明示選択によってのみ表示言語を変更する。著者本文の翻訳・永続化・初期言語決定・左右ドロワーの開閉状態は本Processの責務外。現行のEscape・画面遷移・左右ドロワー起動の閉鎖を保持し、欠陥台帳にある外側クリック閉鎖を追加する。表示言語に初期値を強制しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.locale-dropdown.pi |

## 仕様状態
| ID | Domain |
| --- | --- |
| 状態.展開 | boolean |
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
| アイコン操作 | eternalia.ui.locale-dropdown.pi/toggle |
| 選択 | eternalia.ui.locale-dropdown.pi/select |
| 閉鎖操作 | eternalia.ui.locale-dropdown.pi/dismiss |
| 画面遷移 | 画面遷移の成立 |
| ドロワー起動 | 主または副ドロワーが開く操作の成立 |

## 適用範囲

外側クリックは言語アイコンと選択肢を含む領域の外側で成立した実操作を指す。別のダイアログに消費されたEscapeを本Processの受理としない。通常のクリック対象の操作を取り消さない。メニュー非表示時には選択肢の操作自体を提供しない。選択イベントの遅延・二重配送が起きた場合の無作用はDraft上の防御的候補。外側クリック時は起点へ強制フォーカス復帰しないことを候補とし、対象の通常のフォーカス動作を妨げない。実DOMと起点の境界・左右ドロワーとの連携・ヘッダー寸法は実ブラウザにより別途検証する。
