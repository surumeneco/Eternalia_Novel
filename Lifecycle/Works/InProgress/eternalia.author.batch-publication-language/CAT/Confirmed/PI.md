---
kind: pi
id: eternalia.author.batch-publication-language.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.batch-publication-language
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: d2c425b9dc25d2098f4d794f65b66036780b1e6a
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 一括公開操作の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象集合 | 受信 | enum{初回公開と公開中と非公開単語} | 必須 |
| 出力.単一操作表示 | 送信 | 真偽 | 必須 |
| 出力.混在操作表示 | 送信 | 真偽 | 必須 |
| 出力.対象別確認 | 送信 | 真偽 | 必須 |
| 出力.取消無変更 | 送信 | 真偽 | 必須 |
| 出力.対象別結果 | 送信 | 真偽 | 必須 |
| 出力.操作契約維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 一括公開操作 |

## 制約
| 式 |
| --- |
