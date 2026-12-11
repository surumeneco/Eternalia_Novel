---
kind: tce
id: eternalia.public.timeline-comparison-empty.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.timeline-comparison-empty
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.timeline-comparison-empty.pi"]
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# TCE: 比較年の有無を区別する公開年表

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| empty | 空比較観測 | `入力.断面 == "空比較状態"` | 1 | `出力.全公開区分に出来事なし = 真; 出力.公開出来事なし = 真; 出力.未配置のみの区別 = 真; 出力.区分リンク維持 = 真; 出力.共通年0と選択復帰 = 真; 出力.区分なしと全個別未選択の区別 = 真; 出力.取得失敗と空状態の区別 = 真; 出力.公開境界維持 = 真` | 320 R19/§4.2.2、400 R-04/R-10/R-13、A-DS11/A-RD12 |
