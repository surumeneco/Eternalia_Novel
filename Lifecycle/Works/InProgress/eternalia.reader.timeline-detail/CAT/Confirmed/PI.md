---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-detail.pi
status: confirmed
process: eternalia.reader.timeline-detail
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 96b2e487942f2706e0d48ab0c34efa5623c76b63
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 年表詳細の公開観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{区分既知,区分未知,出来事負年,出来事零年,出来事換算不能,誤経路} | 必須 |
| 出力.年表示一致 | 送信 | 真偽 | 必須 |
| 出力.リンク一覧一致 | 送信 | 真偽 | 必須 |
| 出力.内部キーなし | 送信 | 真偽 | 必須 |
| 出力.不可視 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| show | 受付 | 詳細表示 |

## 制約
| 式 |
| --- |
