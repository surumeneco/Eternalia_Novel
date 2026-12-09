---
kind: tce
id: eternalia.author.grid-state-feedback.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-state-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: cd8a34c0ec1a4d3a779f265b2cf945701f867442
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-state-feedback.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 初期空・親・絞込・失敗と復旧

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| feedback | 一覧状態確認 | `入力.対象断面 == "空状態と取得失敗"` | 1 | `出力.初期空 = 真; 出力.親未登録 = 真; 出力.親選択待ち = 真; 出力.絞込0件解除 = 真; 出力.取得失敗再試行 = 真; 出力.認証認可失敗分離 = 真; 出力.所属保存境界 = 真; 出力.タグ取得失敗と再試行 = 真; 出力.タグ復旧時の所属入力保持 = 真` | 320 §5/A05–A15、A-CW02/04、CM-12/14、ST-04、U09 |
