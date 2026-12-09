---
cat_version: '0.3'
kind: tce
id: eternalia.author.setting-section-editor.tce
status: confirmed
process: eternalia.author.setting-section-editor
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.setting-section-editor.pi"]
base_revision: 42ab968eb1f77a13cff2b10580ac02e8379b0346
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: プリセット・設定項目の受入断面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| category | 編集操作 | `入力.条件 == "設定作成編集一連操作"` | 1 | `出力.表示適合 = 真; 出力.入力保持 = 真; 出力.書込み適合 = 真; 出力.導線適合 = 真` | ST-02/03/E06〜08/AC-49/50/67 |
| cancel | 編集操作 | `入力.条件 == "未保存離脱取消"` | 1 | `出力.表示適合 = 真; 出力.入力保持 = 真; 出力.書込み適合 = 真; 出力.導線適合 = 真` | ST-02/03/E06〜08/AC-49/50/67 |
