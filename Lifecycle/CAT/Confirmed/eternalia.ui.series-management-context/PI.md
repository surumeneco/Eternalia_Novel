---
cat_version: '0.3'
kind: pi
id: eternalia.ui.series-management-context.pi
status: confirmed
process: eternalia.ui.series-management-context
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: 78fa46f431dd3e9fc140dee3b134991fc49e272a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: eternalia.ui.series-management-context.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.主見出し | 送信 | 列挙{対象シリーズ名, 汎用名, その他} | 必須 |
| 出力.祖先経路 | 送信 | 列挙{正規階層, 不足, 不一致} | 必須 |
| 出力.現在地 | 送信 | 列挙{対象名非リンク, 対象名リンク, 不足, 不一致} | 必須 |
| 出力.主操作 | 送信 | 列挙{対象編集, 他対象編集, なし, 重複} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| open-series | 受付 | 管理ページ表示 |

## 制約
| 式 |
| --- |
