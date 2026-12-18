---
cat_version: '0.3'
kind: tce
id: eternalia.author.oauth-recovery.tce
status: confirmed
process: eternalia.author.oauth-recovery
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.oauth-recovery.pi"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---

# TCE: 失敗から安全に回復する

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| oauth.callback-failure | 認可失敗 | `真` | 1 | `出力.無効応答安全回復 = 真; 出力.取消安全回復 = 真; 出力.作者セッション非発行 = 真` | A-BE06 |
