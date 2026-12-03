---
cat_version: '0.3'
kind: pi
id: eternalia.ui.publication-management-context.pi
status: confirmed
process: eternalia.ui.publication-management-context
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: e0eacd301802f3d4a94b1abe499bf43426b468da
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: eternalia.ui.publication-management-context.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.再選択なし | 送信 | 真偽 | 必須 |
| 出力.系列行なし | 送信 | 真偽 | 必須 |
| 出力.四領域 | 送信 | 真偽 | 必須 |
| 出力.親経路 | 送信 | 真偽 | 必須 |
| 出力.戻り先 | 送信 | 真偽 | 必須 |
| 出力.系列固定 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open | 受付 | 文脈表示 |

## 制約
| 式 |
| --- |
