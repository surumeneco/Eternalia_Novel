---
cat_version: '0.3'
kind: pi
id: eternalia.author.master-row-edit.pi
status: confirmed
process: eternalia.author.master-row-edit
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---

# PI: 行別入力と保存結果

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author.master | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.タグ別行入力保持 | 送信 | 真偽 | 必須 |
| 出力.区分別行入力保持 | 送信 | 真偽 | 必須 |
| 出力.保存対象だけ反映 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| save-other | 受付 | 別行保存 |

## 制約
| 式 |
| --- |
