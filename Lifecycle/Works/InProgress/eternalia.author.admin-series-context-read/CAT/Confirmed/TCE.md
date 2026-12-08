---
kind: tce
id: eternalia.author.admin-series-context-read.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-series-context-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 97291dcf78d10c7076519059ee2ca1866648ed12
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-series-context-read.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 管理文脈の限定取得と保護

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| context.read | 文脈取得 | `入力.断面 == "文脈取得"` | 1 | `出力.対象シリーズ名のみの取得 = 真; 出力.認証認可と不存在の境界 = 真; 出力.管理画面の所属と取得失敗復旧 = 真` | 230 §5、310、420 A-BE01部分 |
