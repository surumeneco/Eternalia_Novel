---
kind: tce
id: eternalia.author.editor-publication-status.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-publication-status
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 07bfa7835c8464e91ae07c99cf89e9e23a476939
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.editor-publication-status.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 個別公開状態の比較・選択・結果保護

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| state | 個別公開状態 | `入力.条件 == "公開状態と時刻"` | 1 | `出力.公開版設定分離 = 真; 出力.自身非公開 = 真; 出力.予約期限再評価 = 真; 出力.公開版祖先判定 = 真; 出力.権威時刻欠落 = 真; 出力.表示操作無変更 = 真` | PB-05/10/12、320 §4.3、A-PB07 |
