---
kind: tce
id: eternalia.reader.excerpts-history.tce
cat_version: '0.3'
status: confirmed
process: eternalia.reader.excerpts-history
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 4e5a0bfcfc1cc54843af6f4496e8b7365b2d4846
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.reader.excerpts-history.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 公開一覧・検索抜粋と復帰

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| excerpt | 公開一覧検索確認 | `入力.対象断面 == "抜粋と検索復帰"` | 1 | `出力.ホーム抜粋 = 真; 出力.シリーズ一覧抜粋 = 真; 出力.領域一覧抜粋 = 真; 出力.検索抜粋 = 真; 出力.検索条件復帰 = 真; 出力.条件解除 = 真; 出力.公開境界保持 = 真` | 320 §2.1/§3 R22、A-CW06 |
