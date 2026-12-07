---
kind: tce
id: eternalia.author.management-entry-context.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.management-entry-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: da81744c9545f9099158078f9deb091734a329b1
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.management-entry-context.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 管理入口の現在地

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| entry.context | 管理入口閲覧 | `入力.断面 == "管理入口"` | 1 | `出力.祖先 = 真; 出力.現在地 = 真; 出力.所属 = 真; 出力.取得失敗時の名称非露出 = 真; 出力.領域復旧 = 真; 出力.匿名保護 = 真; 出力.狭幅 = 真` | 320 §2.4/A04/A08/A17/A18/A19、420 A-IA02/U09/U20 |
