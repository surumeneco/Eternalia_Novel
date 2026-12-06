---
kind: tce
id: eternalia.public.reader-route.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.reader-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: bc734a648719e54a034798e3f94b90a34eb8b2f9
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.reader-route.pi"]
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# TCE: 正規閲覧経路と公開ジャンプ

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| route | 経路確認 | `入力.対象断面 == "読者正規経路と作者作成導線の固定検証断面"` | 1 | `出力.旧閲覧経路廃止 = 真; 出力.正規閲覧経路 = 真; 出力.公開境界維持 = 真; 出力.ジャンプ正規化 = 真; 出力.作成導線維持 = 真; 出力.閲覧時変更なし = 真; 出力.ジャンプ失敗再試行 = 真` | U20、230、320 R01〜R23、A-IA08/A-RD06、CM-09、400 AC-19/55/56/66/79/80/82/92/95 |
