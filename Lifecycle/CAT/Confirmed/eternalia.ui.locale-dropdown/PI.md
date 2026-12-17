---
cat_version: '0.3'
kind: pi
id: eternalia.ui.locale-dropdown.pi
status: confirmed
process: eternalia.ui.locale-dropdown
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: []
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# PI: 言語選択と取消・遷移時の閉鎖

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{外側クリック,取消,日本語,英語,主メニュー,副メニュー,画面遷移} | 必須 |
| 出力.展開 | 送信 | 真偽 | 必須 |
| 出力.言語 | 送信 | enum{ja,en} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| choose | 受付 | 言語メニュー操作 |

## 制約
| 式 |
| --- |
