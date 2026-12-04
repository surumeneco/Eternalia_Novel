---
cat_version: '0.3'
kind: pi
id: eternalia.ui.locale-dropdown.pi
status: draft
process: eternalia.ui.locale-dropdown
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/961d291f493df219ac36cf88108d302d680c51ef/apps/web/app/layouts/default.vue
refs: []
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
---

# PI: eternalia.ui.locale-dropdown.pi

表示言語・選択肢の表示状態・明示的なフォーカス復帰を利用者が観測する。実装の変数名・DOM属性を指定しない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.選択言語 | 受信 | enum{ja,en} | 不在 |
| 入力.閉鎖理由 | 受信 | enum{Esc,外側} | 不在 |
| 出力.展開 | 送信 | boolean | 必須 |
| 出力.言語 | 送信 | enum{ja,en} | 必須 |
| 出力.起点復帰 | 送信 | boolean | 任意 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| toggle | 受付 | アイコン操作 |
| select | 受付 | 選択 |
| dismiss | 受付 | 閉鎖操作 |
| toggle-view | 提供 | アイコン操作 |
| select-view | 提供 | 選択 |
| dismiss-view | 提供 | 閉鎖操作 |
| navigation-view | 提供 | 画面遷移 |
| drawer-view | 提供 | ドロワー起動 |

## 操作別存在
| 操作 | 項目 | 存在 |
| --- | --- | --- |
| select | 入力.選択言語 | 必須 |
| dismiss | 入力.閉鎖理由 | 必須 |

## 制約
| 式 |
| --- |

出力.起点復帰が真なら、操作完了時に実際の言語アイコンがフォーカスを得る。項目不在は本Processが強制移動を要求しないことを表す。外側クリックの通常フォーカスは別の操作先の責務。
