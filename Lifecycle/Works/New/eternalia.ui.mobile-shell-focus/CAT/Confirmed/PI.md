---
cat_version: '0.3'
kind: pi
id: eternalia.ui.mobile-shell-focus.pi
status: confirmed
process: eternalia.ui.mobile-shell-focus
source_refs:
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
refs: []
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
---
# PI: 左右メニューの切替、背景操作と焦点復帰

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui.shell | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{主切替,副切替,取消,背景,広幅化,循環} | 必須 |
| 出力.背景操作可 | 送信 | 真偽 | 必須 |
| 出力.表示 | 送信 | enum{閉,主,副} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| toggle | 受付 | メニュー操作 |

## 制約
| 式 |
| --- |
