---
kind: tce
id: eternalia.public.language-following.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.language-following
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: a56aac62ea143cb489cb758a0e56848e910fca69
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.language-following.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 文字比較と選択後続情報

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| language.following | 言語詳細閲覧 | `入力.断面 == "最大文字数"` | 1 | `出力.比較情報保持 = 真; 出力.反復抑制 = 真; 出力.選択関係一致 = 真; 出力.公開境界保持 = 真; 出力.狭幅操作 = 真` | 320 R16、LG-01〜05/11、PB-02/03/15 |
