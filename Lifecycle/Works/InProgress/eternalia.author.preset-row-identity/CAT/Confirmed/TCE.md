---
kind: tce
id: eternalia.author.preset-row-identity.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.preset-row-identity
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 9d8578548ebe0e1459e7521e8d0ee8317e6e0951
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.preset-row-identity.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: プリセット行の連続編集

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| preset.identity | プリセット編集 | `入力.断面 == "プリセット編集"` | 1 | `出力.編集移動時の行同一性 = 真; 出力.削除後の連続操作フォーカス = 真; 出力.入力順序と保存形式の維持 = 真` | 320 RepeatCollection/E06、420 A-LC05 |
