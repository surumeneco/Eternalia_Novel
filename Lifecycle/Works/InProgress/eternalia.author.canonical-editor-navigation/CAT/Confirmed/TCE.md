---
kind: tce
id: eternalia.author.canonical-editor-navigation.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.canonical-editor-navigation
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: f8a2b409d0d5a1e11c5d47327b0035c267d8b1ff
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.canonical-editor-navigation.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 正規個別編集の表示と復帰

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| context | 表示 | `入力.条件 == "全種別作成編集"` | 1 | `出力.主見出し = 真; 出力.正規現在地 = 真; 出力.所属復帰 = 真; 出力.旧管理操作なし = 真; 出力.書込なし = 真` | 320 Breadcrumb/PageTitle・E01〜E13、200、230、A-ED05 |
