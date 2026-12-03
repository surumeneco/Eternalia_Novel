---
cat_version: '0.3'
kind: pi
id: eternalia.ui.reading-page-controls.pi
status: confirmed
process: eternalia.ui.reading-page-controls
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: eternalia.ui.reading-page-controls.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.総ページ数 | 受信 | 整数[2..1000] | 必須 |
| 出力.初期上側 | 送信 | 整数[1..1000] またはnull | 必須 |
| 出力.初期下側 | 送信 | 整数[1..1000] またはnull | 必須 |
| 出力.上側総数 | 送信 | 整数[2..1000] またはnull | 必須 |
| 出力.下側総数 | 送信 | 整数[2..1000] またはnull | 必須 |
| 出力.次移動上側 | 送信 | 整数[1..1000] またはnull | 必須 |
| 出力.次移動下側 | 送信 | 整数[1..1000] またはnull | 必須 |
| 出力.次移動本文 | 送信 | 整数[1..1000] またはnull | 必須 |
| 出力.上側復帰可視 | 送信 | 真偽 | 必須 |
| 出力.前移動上側 | 送信 | 整数[1..1000] またはnull | 必須 |
| 出力.前移動下側 | 送信 | 整数[1..1000] またはnull | 必須 |
| 出力.前移動本文 | 送信 | 整数[1..1000] またはnull | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| page-roundtrip | 受付 | 本文ページ往復 |

## 制約
| 式 |
| --- |
