---
kind: tce
id: eternalia.author.editor-route.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: a4edcaf9ecfeb0c8bcb1943f2188e30f63a3ad71
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.editor-route.pi"]
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# TCE: 正規個別編集とShell認証操作

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| route | 経路確認 | `入力.対象断面 == "作者と匿名の正規個別編集経路とShell認証操作"` | 1 | `出力.旧編集経路廃止 = 真; 出力.正規編集所属 = 真; 出力.正規作成所属 = 真; 出力.匿名保護 = 真; 出力.不正指定拒否 = 真; 出力.閲覧時変更なし = 真; 出力.ログアウト離脱保護 = 真; 出力.ログアウト可能 = 真` | U09/U20、230、320 A01/E01〜E13、A-IA10/A-ED01/02、400 AC-01/19/22/56/66 |
