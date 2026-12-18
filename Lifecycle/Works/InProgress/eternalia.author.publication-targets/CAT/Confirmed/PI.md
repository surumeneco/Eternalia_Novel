---
kind: pi
id: eternalia.author.publication-targets.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-targets
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 9d0599a7c6a14e1de56c3873a40c15643f3e3466
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 公開操作対象の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{全12種の非公開対象と公開版なし} | 必須 |
| 出力.個別操作一意 | 送信 | 真偽 | 必須 |
| 出力.管理行操作一意 | 送信 | 真偽 | 必須 |
| 出力.全種別個別所属 | 送信 | 真偽 | 必須 |
| 出力.全種別管理行所属 | 送信 | 真偽 | 必須 |
| 出力.取消無変更 | 送信 | 真偽 | 必須 |
| 出力.正規経路 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 対象確認 |

## 制約
| 式 |
| --- |
