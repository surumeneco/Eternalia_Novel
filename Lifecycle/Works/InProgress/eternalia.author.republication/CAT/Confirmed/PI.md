---
kind: pi
id: eternalia.author.republication.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.republication
source_refs:
  - https://drive.google.com/file/d/1YgJaY4gQQ5Stla9sdS5F05P-LMUTbZr_/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 2aba3bc070ace13752e3332c2b7f6b45a8536843
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 再公開境界の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{非公開から公開} | 必須 |
| 出力.保存済み版の再公開 | 送信 | 真偽 | 必須 |
| 出力.予約版固定 | 送信 | 真偽 | 必須 |
| 出力.日時変更のみ | 送信 | 真偽 | 必須 |
| 出力.子孫と別対象不変 | 送信 | 真偽 | 必須 |
| 出力.公開版なしと競合拒否 | 送信 | 真偽 | 必須 |
| 出力.所属反映 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| reopen | 受付 | 再公開 |

## 制約
| 式 |
| --- |
