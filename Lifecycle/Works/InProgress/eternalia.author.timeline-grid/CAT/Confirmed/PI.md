---
cat_version: '0.3'
kind: pi
id: eternalia.author.timeline-grid.pi
status: confirmed
process: eternalia.author.timeline-grid
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: ae518937418af4b964659934af5cdafb86631710
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 年表グリッドの表示観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{年代区分,全出来事,区分選択} | 必須 |
| 出力.年列一致 | 送信 | 真偽 | 必須 |
| 出力.所属と行一致 | 送信 | 真偽 | 必須 |
| 出力.追加先一致 | 送信 | 真偽 | 必須 |
| 出力.編集先一致 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| show | 受付 | 管理表示 |

## 制約
| 式 |
| --- |
