---
kind: pi
id: eternalia.public.child-summaries.pi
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
refs: []
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 親別公開情報の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.public | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{公開投影における編・部・カテゴリ・言語の集約と章の日時} | 必須 |
| 出力.公開開始日時投影 | 送信 | 真偽 | 必須 |
| 出力.編部最新章 | 送信 | 真偽 | 必須 |
| 出力.カテゴリ公開設定数 | 送信 | 真偽 | 必須 |
| 出力.カテゴリ最新設定 | 送信 | 真偽 | 必須 |
| 出力.言語最新単語 | 送信 | 真偽 | 必須 |
| 出力.同一対象一リンク | 送信 | 真偽 | 必須 |
| 出力.非公開と下書き秘匿 | 送信 | 真偽 | 必須 |
| 出力.公開日時と更新日時の表示 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 公開集約確認 |

## 制約
| 式 |
| --- |
