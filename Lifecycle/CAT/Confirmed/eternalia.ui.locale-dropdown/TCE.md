---
cat_version: '0.3'
kind: tce
id: eternalia.ui.locale-dropdown.tce
status: confirmed
process: eternalia.ui.locale-dropdown
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.ui.locale-dropdown.pi"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# TCE: 言語選択と取消・遷移時の閉鎖

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| locale.outside | 言語メニュー操作 | `入力.操作 == "外側クリック"` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語; 状態.言語 = 状態.言語` | 420 A-X05、UX-05、AC-87、R-03 |
| locale.escape | 言語メニュー操作 | `入力.操作 == "取消"` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語; 状態.言語 = 状態.言語` | 420 A-X05、UX-05、AC-87、R-03 |
| locale.ja | 言語メニュー操作 | `入力.操作 == "日本語"` | 1 | `出力.展開 = 偽; 出力.言語 = "ja"; 状態.言語 = "ja"` | 420 A-X05、UX-05、AC-87、R-03 |
| locale.en | 言語メニュー操作 | `入力.操作 == "英語"` | 1 | `出力.展開 = 偽; 出力.言語 = "en"; 状態.言語 = "en"` | 420 A-X05、UX-05、AC-87、R-03 |
| locale.nav | 言語メニュー操作 | `入力.操作 == "主メニュー"` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語; 状態.言語 = 状態.言語` | 420 A-X05、UX-05、AC-87、R-03 |
| locale.side | 言語メニュー操作 | `入力.操作 == "副メニュー"` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語; 状態.言語 = 状態.言語` | 420 A-X05、UX-05、AC-87、R-03 |
| locale.navigate | 言語メニュー操作 | `入力.操作 == "画面遷移"` | 1 | `出力.展開 = 偽; 出力.言語 = 状態.言語; 状態.言語 = 状態.言語` | 420 A-X05、UX-05、AC-87、R-03 |
