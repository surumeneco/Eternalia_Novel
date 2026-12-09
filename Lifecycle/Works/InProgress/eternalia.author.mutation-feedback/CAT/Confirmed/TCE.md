---
kind: tce
id: eternalia.author.mutation-feedback.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.mutation-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: cd8a34c0ec1a4d3a779f265b2cf945701f867442
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.mutation-feedback.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: メモ保存結果・再取得失敗・競合の分離

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| feedback | メモ保存状態確認 | `入力.対象断面 == "保存と再取得"` | 1 | `出力.新規保存反映 = 真; 出力.更新保存反映 = 真; 出力.次回保存改訂 = 真; 出力.再取得失敗保持 = 真; 出力.結果未確認分離 = 真; 出力.競合入力保持 = 真; 出力.保存境界保持 = 真; 出力.メモタグ検索失敗表示 = 真; 出力.タグ再試行と編集入力保持 = 真` | 320 §4.4/§5、A-CW02/04、CM-02/12/13、A17/E14 |
