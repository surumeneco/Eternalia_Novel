---
kind: pi
id: eternalia.author.editor-publication-status.pi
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
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 個別公開状態画面の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{公開状態と時刻} | 必須 |
| 出力.公開版設定分離 | 送信 | 真偽 | 必須 |
| 出力.自身非公開 | 送信 | 真偽 | 必須 |
| 出力.予約期限再評価 | 送信 | 真偽 | 必須 |
| 出力.公開版祖先判定 | 送信 | 真偽 | 必須 |
| 出力.権威時刻欠落 | 送信 | 真偽 | 必須 |
| 出力.表示操作無変更 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 個別公開状態 |

## 制約
| 式 |
| --- |
