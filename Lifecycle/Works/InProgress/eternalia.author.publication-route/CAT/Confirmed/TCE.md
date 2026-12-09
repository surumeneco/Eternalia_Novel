---
kind: tce
id: eternalia.author.publication-route.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 14dbaefaab1280d4cd721856bba689b726ee0de1
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.publication-route.pi"]
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# TCE: 公開管理の正規経路と所属の限定

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| route | 経路確認 | `入力.対象断面 == "作者と匿名の正規旧経路および所属指定"` | 1 | `出力.旧経路廃止 = 真; 出力.正規所属限定 = 真; 出力.正規往復 = 真; 出力.対象指定隔離 = 真; 出力.匿名保護 = 真; 出力.未登録シリーズ保護 = 真; 出力.閲覧時変更なし = 真` | U09/U17/U20、230、320 A16、A-IA04/06、A-PB08、400 R-07/R-11 |
