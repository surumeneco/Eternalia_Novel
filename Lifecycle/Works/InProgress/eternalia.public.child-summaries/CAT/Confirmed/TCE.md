---
kind: tce
id: eternalia.public.child-summaries.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.child-summaries
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 3b99a543f95710248bd54b616a9b43d302543cfe
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.child-summaries.pi"]
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 親別公開情報

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| summary | 公開集約確認 | `入力.対象断面 == "公開投影における編・部・カテゴリ・言語の集約と章の日時"` | 1 | `出力.公開開始日時投影 = 真; 出力.編部最新章 = 真; 出力.カテゴリ公開設定数 = 真; 出力.カテゴリ最新設定 = 真; 出力.言語最新単語 = 真; 出力.同一対象一リンク = 真; 出力.非公開と下書き秘匿 = 真; 出力.公開日時と更新日時の表示 = 真` | PB-19、230 §3.1/5、320 R06/R07/R08/R09/R10/R14、420 A-RD10 |
