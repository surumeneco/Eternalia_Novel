---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-comparison.pi
status: confirmed
process: eternalia.reader.timeline-comparison
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: f895704332a4514d29a6a6ae50fa13a415f79f0a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 年表比較の表示観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{全区分,二つ,単一区分,選択なし,公開区分なし,出来事なし,取得失敗} | 必須 |
| 出力.列数 | 送信 | integer | 必須 |
| 出力.行数 | 送信 | integer | 必須 |
| 出力.換算済件数 | 送信 | integer | 必須 |
| 出力.未換算件数 | 送信 | integer | 必須 |
| 出力.選択要求 | 送信 | 真偽 | 必須 |
| 出力.公開区分なし | 送信 | 真偽 | 必須 |
| 出力.出来事なし | 送信 | 真偽 | 必須 |
| 出力.取得失敗 | 送信 | 真偽 | 必須 |
| 出力.配置一致 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| compare | 受付 | 年表比較 |

## 制約
| 式 |
| --- |
