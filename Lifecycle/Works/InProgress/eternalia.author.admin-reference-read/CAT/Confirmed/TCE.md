---
kind: tce
id: eternalia.author.admin-reference-read.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-reference-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 992d566329ce0171c8ba4ed2563357f014ad4d69
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-reference-read.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 参考資料の限定取得・保護

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| reference.read | 資料取得 | `入力.断面 == "資料取得"` | 1 | `出力.検索結果と詳細の限定 = 真; 出力.作者認可と所属境界 = 真; 出力.四編集面と入力の維持 = 真; 出力.検索意味と永続データの維持 = 真` | 230 §5、310、420 A-BE01部分、A-ED09 |
