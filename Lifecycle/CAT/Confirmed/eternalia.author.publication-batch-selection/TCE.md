---
cat_version: '0.3'
kind: tce
id: eternalia.author.publication-batch-selection.tce
status: confirmed
process: eternalia.author.publication-batch-selection
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.publication-batch-selection.pi"]
base_revision: ca37e6a8bc9baf17bffa4cb756a03e5f1c51fa08
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 一括公開の絞込、確認、取消と競合

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| hidden | 公開対象の操作 | `入力.操作 == "選択後に絞込"` | 1 | `出力.確認中 = 偽; 出力.選択 = "非表示を含む"; 出力.反映 = "なし"` | 230 §3・5・6、320 §4.3、420 A-PB09、AC-94 |
| confirm | 公開対象の操作 | `入力.操作 == "二件を確認"` | 1 | `出力.確認中 = 真; 出力.選択 = "両行"; 出力.反映 = "なし"` | 230 §3・5・6、320 §4.3、420 A-PB09、AC-94 |
| cancel | 公開対象の操作 | `入力.操作 == "取消"` | 1 | `出力.確認中 = 偽; 出力.選択 = "両行"; 出力.反映 = "なし"` | 230 §3・5・6、320 §4.3、420 A-PB09、AC-94 |
| partial | 公開対象の操作 | `入力.操作 == "一件が競合"` | 1 | `出力.確認中 = 偽; 出力.選択 = "失敗行"; 出力.反映 = "成功行"` | 230 §3・5・6、320 §4.3、420 A-PB09、AC-94 |
