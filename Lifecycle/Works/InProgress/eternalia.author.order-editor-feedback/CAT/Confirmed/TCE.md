---
kind: tce
id: eternalia.author.order-editor-feedback.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.order-editor-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: cae2d45e4c409a2daae9378ce8ec7dbc4078bdb9
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.order-editor-feedback.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 管理編集の表示と並べ替え結果

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| feedback | 管理編集結果確認 | `入力.対象断面 == "管理編集結果"` | 1 | `出力.通常編集の内部改訂非表示 = 真; 出力.認証不可の操作案内 = 真; 出力.並べ替え結果未確認 = 真; 出力.並べ替え拒否 = 真; 出力.競合入力保持 = 真; 出力.再取得と再操作 = 真; 出力.対象外不変 = 真` | 320 §2.3/E16/§5、A-CW01/02 |
