---
kind: pi
id: eternalia.author.visibility-actions.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.visibility-actions
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 327975517ef902c2f4059e2d44e6aafe4b306d6b
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 公開設定変更の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{公開中と非公開と公開版なし} | 必須 |
| 出力.個別確認 | 送信 | 真偽 | 必須 |
| 出力.取消保持 | 送信 | 真偽 | 必須 |
| 出力.非公開版保持 | 送信 | 真偽 | 必須 |
| 出力.再公開下書き反映 | 送信 | 真偽 | 必須 |
| 出力.一括対象別確認 | 送信 | 真偽 | 必須 |
| 出力.一括対象別結果 | 送信 | 真偽 | 必須 |
| 出力.一括永続状態 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 公開設定操作 |

## 制約
| 式 |
| --- |
