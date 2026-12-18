---
cat_version: '0.3'
kind: pi
id: eternalia.author.catalog-cutover.pi
status: confirmed
process: eternalia.author.catalog-cutover
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: []
base_revision: 6a6ae67b56ae088a35de88f6a4271ef959a7f06a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 所属必須化の有限観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{所属契約} | 必須 |
| 出力.DB所属必須 | 送信 | 真偽 | 必須 |
| 出力.未所属操作拒否 | 送信 | 真偽 | 必須 |
| 出力.旧API廃止 | 送信 | 真偽 | 必須 |
| 出力.系列契約維持 | 送信 | 真偽 | 必須 |
| 出力.全体区分維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 所属契約確認 |

## 制約
| 式 |
| --- |
