---
kind: tce
id: eternalia.author.canonical-order.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.canonical-order
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 6a0af6ad5c7c8406ed01e974c7a81473ef3d9e45
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.canonical-order.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 所属固定・反映・競合時の保持

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| order | 並べ替え | `入力.条件 == "同親兄弟と他系列"` | 1 | `出力.正規入口 = 真; 出力.固定所属種別 = 真; 出力.全兄弟のみ = 真; 出力.取消保持 = 真; 出力.反映と再取得 = 真; 出力.公開順のみ変更 = 真; 出力.他親不変 = 真; 出力.競合保持 = 真; 出力.不正経路拒否 = 真; 出力.単語手動順なし = 真` | WR-03、230、320 E16、400 AC-02/R-06、A-IA05 |
