---
kind: tce
id: eternalia.author.order-route.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.order-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: f3b5f47635e964b0f2f3d0bfa93fd7e37e9b2c63
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.order-route.pi"]
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# TCE: 並べ替えの正規経路と所属の限定

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| route | 経路確認 | `入力.対象断面 == "作者と匿名の10種正規並べ替え経路"` | 1 | `出力.旧経路廃止 = 真; 出力.正規所属限定 = 真; 出力.正規往復 = 真; 出力.不正経路拒否 = 真; 出力.匿名保護 = 真; 出力.閲覧時変更なし = 真` | U09/U20、230、320 E16、A-IA05、WR-03、400 AC-02/R-06/R-11 |
