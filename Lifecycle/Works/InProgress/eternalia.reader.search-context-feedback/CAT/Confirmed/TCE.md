---
kind: tce
id: eternalia.reader.search-context-feedback.tce
cat_version: '0.3'
status: confirmed
process: eternalia.reader.search-context-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 7d375f5097ed12d77eee54c317a6639e7511a1e3
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.reader.search-context-feedback.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: シリーズ固定、状態別表示と復旧

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| search | 公開検索確認 | `入力.対象断面 == "固定範囲と検索状態"` | 1 | `出力.固定シリーズ = 真; 出力.未選択からの確定 = 真; 出力.条件解除 = 真; 出力.初期空 = 真; 出力.取得失敗再試行 = 真; 出力.公開範囲保持 = 真` | 230 正規検索、320 R22/§5、U09、A-CW02/04、A-RD06、PB-10 |
