---
cat_version: '0.3'
kind: tce
id: eternalia.ui.chapter-navigation-placement.tce
status: confirmed
process: eternalia.ui.chapter-navigation-placement
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.chapter-navigation-placement.pi"]
base_revision: 2b94d6f60dc97db6b378a24f5577d1d5ee1c3af9
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 公開章に応じた前章・目次・次章の配置

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| narrow.first | 章末表示 | `入力.表示幅 == "狭幅" かつ 入力.章 == "先頭"` | 1 | `出力.前章 = 偽; 出力.目次 = 真; 出力.次章 = 真` | 320 R09、420 A-RD08、400 R-10 |
| narrow.middle | 章末表示 | `入力.表示幅 == "狭幅" かつ 入力.章 == "中間"` | 1 | `出力.前章 = 真; 出力.目次 = 真; 出力.次章 = 真` | 320 R09、420 A-RD08、400 R-10 |
| narrow.last | 章末表示 | `入力.表示幅 == "狭幅" かつ 入力.章 == "末尾"` | 1 | `出力.前章 = 真; 出力.目次 = 真; 出力.次章 = 偽` | 320 R09、420 A-RD08、400 R-10 |
| narrow.only | 章末表示 | `入力.表示幅 == "狭幅" かつ 入力.章 == "単独"` | 1 | `出力.前章 = 偽; 出力.目次 = 真; 出力.次章 = 偽` | 320 R09、420 A-RD08、400 R-10 |
| wide.first | 章末表示 | `入力.表示幅 == "広幅" かつ 入力.章 == "先頭"` | 1 | `出力.前章 = 偽; 出力.目次 = 真; 出力.次章 = 真` | 320 R09、420 A-RD08、400 R-10 |
| wide.middle | 章末表示 | `入力.表示幅 == "広幅" かつ 入力.章 == "中間"` | 1 | `出力.前章 = 真; 出力.目次 = 真; 出力.次章 = 真` | 320 R09、420 A-RD08、400 R-10 |
| wide.last | 章末表示 | `入力.表示幅 == "広幅" かつ 入力.章 == "末尾"` | 1 | `出力.前章 = 真; 出力.目次 = 真; 出力.次章 = 偽` | 320 R09、420 A-RD08、400 R-10 |
| wide.only | 章末表示 | `入力.表示幅 == "広幅" かつ 入力.章 == "単独"` | 1 | `出力.前章 = 偽; 出力.目次 = 真; 出力.次章 = 偽` | 320 R09、420 A-RD08、400 R-10 |
