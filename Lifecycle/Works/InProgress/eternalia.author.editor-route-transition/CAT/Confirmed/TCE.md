---
kind: tce
id: eternalia.author.editor-route-transition.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-route-transition
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: c953a42c97c0898d79a0bbdb717f9ce2cfe7fd53
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.editor-route-transition.pi"]
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 設定項目の独立編集時に旧フォームを操作しない

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| transition | 独立編集 | `入力.断面 == "設定項目遷移"` | 1 | `出力.遷移中旧フォーム数 = 0; 出力.保存要求数 = 1; 出力.保存対象一致 = 真; 出力.送信本文 = "独立して編集した本文"; 出力.保存HTTP = 200; 出力.永続本文 = "独立して編集した本文"; 出力.親不変 = 真; 出力.公開版不変 = 真` | ST-02/03、AC-50、R-06、200正規対象 |
