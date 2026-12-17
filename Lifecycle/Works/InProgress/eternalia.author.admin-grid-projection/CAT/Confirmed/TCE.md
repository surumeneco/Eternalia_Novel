---
kind: tce
id: eternalia.author.admin-grid-projection.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-grid-projection
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 614cb388681ae7d87466a765f51fefc196b16df6
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-grid-projection.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 管理一覧の認可・所属と表示行

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| grid.chapter | 一覧取得 | `入力.要求 == "作者の章一覧"` | 1 | `出力.応答 = 200; 出力.対象章 = 真` | 230 §5、310、420 A-BE01部分 |
| grid.absent | 一覧取得 | `入力.要求 == "系列外の親"` | 1 | `出力.応答 = 200; 出力.対象章 = 偽` | 230 §5、310、420 A-BE01部分 |
| grid.parameter | 一覧取得 | `入力.要求 == "系列未指定"` | 1 | `出力.応答 = 400; 出力.対象章 = 偽` | 230 §5、310、420 A-BE01部分 |
| grid.anonymous | 一覧取得 | `入力.要求 == "未認証"` | 1 | `出力.応答 = 401; 出力.対象章 = 偽` | 230 §5、310、420 A-BE01部分 |
| grid.outsider | 一覧取得 | `入力.要求 == "作者以外"` | 1 | `出力.応答 = 401; 出力.対象章 = 偽` | 230 §5、310、420 A-BE01部分 |
