---
cat_version: '0.3'
kind: pi
id: eternalia.ui.chapter-navigation-placement.pi
status: confirmed
process: eternalia.ui.chapter-navigation-placement
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: 2b94d6f60dc97db6b378a24f5577d1d5ee1c3af9
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: eternalia.ui.chapter-navigation-placement.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.表示幅 | 受信 | 列挙{狭幅, 広幅} | 必須 |
| 出力.境界リンク適正 | 送信 | 真偽 | 必須 |
| 出力.前位置固定 | 送信 | 真偽 | 必須 |
| 出力.目次位置固定 | 送信 | 真偽 | 必須 |
| 出力.次位置固定 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| chapter-placement | 受付 | 章境界配置確認 |

## 制約
| 式 |
| --- |
