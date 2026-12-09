---
kind: tce
id: eternalia.ui.document-title.tce
cat_version: '0.3'
status: confirmed
process: eternalia.ui.document-title
source_refs:
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: f39293bf2bd126a49606d11a0b6e300cc864490d
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.document-title.pi"]
decision_ref: https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
---
# TCE: 画面の主題と安全な文書タイトル

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| title | 文書タイトル観測 | `入力.断面 == "文書タイトル識別"` | 1 | `出力.公開画面タイトル = 真; 出力.作者画面タイトル = 真; 出力.SSRタイトル = 真; 出力.遷移言語追従 = 真; 出力.拒否画面タイトル = 真; 出力.公開秘匿維持 = 真` | 400 R-04/R-10/AC-96、320 §2、A-DS11、WCAG 2.2 2.4.2 |
