---
kind: tce
id: eternalia.author.grid-context.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 1deece15594de33729c5f34939e6a25575a89e22
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-context.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 管理一覧の現在地

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| grid.context | 管理一覧の閲覧 | `入力.対象断面 == "正規管理一覧"` | 1 | `出力.現在地 = "非リンク"; 出力.祖先 = "正規"; 出力.所属 = "一致"; 出力.取得失敗時の名称 = "非露出"; 出力.再取得 = "復旧"; 出力.匿名 = "保護"; 出力.狭幅 = "収まる"` | 320 §2.4/A02/A05–15、420 A-IA02/U09/U20 |
