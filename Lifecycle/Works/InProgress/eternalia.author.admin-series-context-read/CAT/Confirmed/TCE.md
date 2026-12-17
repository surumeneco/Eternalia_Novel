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
# TCE: シリーズ管理先の名称と読み出し境界

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| series.present | 管理先を開く | `入力.要求 == "作者のシリーズ"` | 1 | `出力.応答 = 200; 出力.シリーズ名 = "対象"` | 230 §5、310、420 A-BE01部分 |
| series.deleted | 管理先を開く | `入力.要求 == "削除済み"` | 1 | `出力.応答 = 200; 出力.シリーズ名 = "なし"` | 230 §5、310、420 A-BE01部分 |
| series.wrong | 管理先を開く | `入力.要求 == "シリーズ以外"` | 1 | `出力.応答 = 200; 出力.シリーズ名 = "なし"` | 230 §5、310、420 A-BE01部分 |
| series.absent | 管理先を開く | `入力.要求 == "存在しないID"` | 1 | `出力.応答 = 200; 出力.シリーズ名 = "なし"` | 230 §5、310、420 A-BE01部分 |
| series.anonymous | 管理先を開く | `入力.要求 == "未認証"` | 1 | `出力.応答 = 401; 出力.シリーズ名 = "なし"` | 230 §5、310、420 A-BE01部分 |
| series.outsider | 管理先を開く | `入力.要求 == "作者以外"` | 1 | `出力.応答 = 401; 出力.シリーズ名 = "なし"` | 230 §5、310、420 A-BE01部分 |
