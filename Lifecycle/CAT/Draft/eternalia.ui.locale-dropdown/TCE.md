---
cat_version: '0.3'
kind: tce
id: eternalia.ui.locale-dropdown.tce
status: draft
process: eternalia.ui.locale-dropdown
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/961d291f493df219ac36cf88108d302d680c51ef/apps/web/app/layouts/default.vue
refs: ["eternalia.ui.locale-dropdown.pi"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
---

# TCE: eternalia.ui.locale-dropdown.tce

網羅要求: closed

## 振る舞い

| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| locale.toggle.open | アイコン操作 | `状態.展開 == 偽` | 1 | `状態.展開 = 真; 出力.展開 = 真; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.toggle.close | アイコン操作 | `状態.展開 == 真` | 1 | `状態.展開 = 偽; 出力.展開 = 偽; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.select.open | 選択 | `状態.展開 == 真` | 1 | `状態.展開 = 偽; 状態.言語 = 入力.選択言語; 出力.展開 = 偽; 出力.言語 = 入力.選択言語; 出力.起点復帰 = 真` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.select.idle | 選択 | `状態.展開 == 偽` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.dismiss.escape | 閉鎖操作 | `状態.展開 == 真 かつ 入力.閉鎖理由 == "Esc"` | 1 | `状態.展開 = 偽; 出力.展開 = 偽; 出力.言語 = 状態.言語; 出力.起点復帰 = 真` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.dismiss.outside | 閉鎖操作 | `状態.展開 == 真 かつ 入力.閉鎖理由 == "外側"` | 1 | `状態.展開 = 偽; 出力.展開 = 偽; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.dismiss.idle | 閉鎖操作 | `状態.展開 == 偽` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.navigation.open | 画面遷移 | `状態.展開 == 真` | 1 | `状態.展開 = 偽; 出力.展開 = 偽; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.navigation.idle | 画面遷移 | `状態.展開 == 偽` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.drawer.open | ドロワー起動 | `状態.展開 == 真` | 1 | `状態.展開 = 偽; 出力.展開 = 偽; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |
| locale.drawer.idle | ドロワー起動 | `状態.展開 == 偽` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語` | 100 UX-05、200 §6.3、400 R03、420 A-X05 |

## 残る検証境界

Draftである。開閉に伴うヘッダー寸法不変、選択肢の表示名と実DOM、外側クリックの検出、実フォーカス復帰、著者本文の不変、左右ドロワーの相互排他は別の実観測・既存Shellとの結合で検証し、このTCEの閉包検査をブラウザの合格とみなさない。
