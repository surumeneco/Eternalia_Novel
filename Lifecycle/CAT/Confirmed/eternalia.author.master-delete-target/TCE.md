---
cat_version: '0.3'
kind: tce
id: eternalia.author.master-delete-target.tce
status: confirmed
process: eternalia.author.master-delete-target
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.master-delete-target.pi"]
base_revision: ea09ce2cea2814c4c5b048d0652d2d57c3741bf2
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---

# TCE: 保存名と編集中の区分名を区別して削除を取り消す

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| delete.cancel | 区分削除取消 | `入力.保存名 != 入力.変更名` | 1 | `出力.確認表示 = 真; 出力.確認対象名 = 入力.保存名; 出力.区分文言 = 真; 出力.タグ文言 = 偽; 出力.入力名 = 入力.変更名; 出力.保存版不変 = 真` | 320 A19/E15/§5、420 A-MT04,A-DS13 |
| delete.unchanged | 区分削除取消 | `入力.保存名 == 入力.変更名` | 1 | `出力.確認表示 = 真; 出力.確認対象名 = 入力.保存名; 出力.区分文言 = 真; 出力.タグ文言 = 偽; 出力.入力名 = 入力.変更名; 出力.保存版不変 = 真` | 320 A19/E15/§5、420 A-MT04,A-DS13 |
