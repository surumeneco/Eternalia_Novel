---
cat_version: '0.3'
kind: pi
id: eternalia.reader.domain-list.pi
status: confirmed
process: eternalia.reader.domain-list
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: 18213ed7784434aa7b95c1263f9620577fcd4363
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 公開単語の検索と設定の並び

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{語義と品詞,綴りと品詞,該当なし,条件解除,空の言語,設定を名称降順} | 必須 |
| 出力.内容 | 送信 | enum{語義一致,綴り一致,全語,なし,設定降順} | 必須 |
| 出力.案内 | 送信 | enum{なし,不一致,公開語なし} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| list | 受付 | 一覧条件変更 |

## 制約
| 式 |
| --- |
