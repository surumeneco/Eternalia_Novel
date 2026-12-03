---
cat_version: '0.3'
kind: pi
id: eternalia.web.admin-ssr-cache.pi
status: confirmed
process: eternalia.web.admin-ssr-cache
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# PI: eternalia.web.admin-ssr-cache.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.方法 | 受信 | enum{GET,HEAD} | 必須 |
| 入力.経路 | 受信 | enum{管理ホーム,管理下位} | 必須 |
| 出力.Cache-Control | 送信 | string | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| request | 受付 | 管理HTML要求 |

## 制約
| 式 |
| --- |
