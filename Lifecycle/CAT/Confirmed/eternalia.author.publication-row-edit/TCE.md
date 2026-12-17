---
cat_version: '0.3'
kind: tce
id: eternalia.author.publication-row-edit.tce
status: confirmed
process: eternalia.author.publication-row-edit
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.publication-row-edit.pi"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---

# TCE: 選択した公開行だけの日時保存

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| save.first | 行別日時保存 | `入力.保存先 == "先頭"` | 1 | `出力.改訂行 = "先頭"; 出力.未保存日時の行 = "後続"` | A-PB05 |
| save.second | 行別日時保存 | `入力.保存先 == "後続"` | 1 | `出力.改訂行 = "後続"; 出力.未保存日時の行 = "先頭"` | A-PB05 |
