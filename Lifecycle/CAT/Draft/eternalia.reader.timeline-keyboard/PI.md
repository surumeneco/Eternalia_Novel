---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-keyboard.pi
status: draft
process: eternalia.reader.timeline-keyboard
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: dc20ff3521feb21fbb6dc79d97b3a72ad9725b0b
refs: []
semantic_contract: markdown-v2
language: ja
---

# PI: eternalia.reader.timeline-keyboard.pi

## 境界

| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目

| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{候補移動,リンク移動} | 必須 |
| 入力.移動先 | 受信 | string | 必須 |
| 入力.現在基準 | 受信 | string | 必須 |
| 出力.対象 | 送信 | string | 必須 |
| 出力.確定基準 | 送信 | string | 必須 |
| 出力.焦点 | 送信 | enum{基準入力,リンク} | 必須 |

## 操作

| ID | 方向 | 起点 |
| --- | --- | --- |
| move | 受付 | 焦点移動 |

## 制約

| 式 |
| --- |

移動先は操作直前の公開候補順またはリンクの移動順から利用者が識別できる安定ID。移動後に実際に表示された要素から入力値を逆算しない。候補移動では入力欄に焦点を残し、リンク移動では該当リンク自体へ移す。
