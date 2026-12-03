---
cat_version: '0.3'
kind: pi
id: eternalia.author.oauth-recovery.pi
status: confirmed
process: eternalia.author.oauth-recovery
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---

# PI: 認証失敗と回復

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author.oauth | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.無効応答安全回復 | 送信 | 真偽 | 必須 |
| 出力.取消安全回復 | 送信 | 真偽 | 必須 |
| 出力.作者セッション非発行 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| callback-failure | 受付 | 認可失敗 |

## 制約
| 式 |
| --- |
