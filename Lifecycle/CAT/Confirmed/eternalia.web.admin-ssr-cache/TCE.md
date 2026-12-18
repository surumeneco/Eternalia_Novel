---
cat_version: '0.3'
kind: tce
id: eternalia.web.admin-ssr-cache.tce
status: confirmed
process: eternalia.web.admin-ssr-cache
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.web.admin-ssr-cache.pi"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# TCE: eternalia.web.admin-ssr-cache.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| admin.html.no-store | 管理HTML要求 | `真` | 1 | `出力.Cache-Control = "private, no-store"` | 420 A-X16、400 R-09 |
