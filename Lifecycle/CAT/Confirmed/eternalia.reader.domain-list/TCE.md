---
cat_version: '0.3'
kind: tce
id: eternalia.reader.domain-list.tce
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
refs: ["eternalia.reader.domain-list.pi"]
base_revision: 18213ed7784434aa7b95c1263f9620577fcd4363
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 公開単語の検索と設定の並び

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| meaning | 一覧条件変更 | `入力.操作 == "語義と品詞"` | 1 | `出力.内容 = "語義一致"; 出力.案内 = "なし"` | 100 LG-07/ST-09、320 R11/R15/§4.2/§5、420 A-RD04/CW04/CW06 |
| spelling | 一覧条件変更 | `入力.操作 == "綴りと品詞"` | 1 | `出力.内容 = "綴り一致"; 出力.案内 = "なし"` | 100 LG-07/ST-09、320 R11/R15/§4.2/§5、420 A-RD04/CW04/CW06 |
| missing | 一覧条件変更 | `入力.操作 == "該当なし"` | 1 | `出力.内容 = "なし"; 出力.案内 = "不一致"` | 100 LG-07/ST-09、320 R11/R15/§4.2/§5、420 A-RD04/CW04/CW06 |
| clear | 一覧条件変更 | `入力.操作 == "条件解除"` | 1 | `出力.内容 = "全語"; 出力.案内 = "なし"` | 100 LG-07/ST-09、320 R11/R15/§4.2/§5、420 A-RD04/CW04/CW06 |
| empty | 一覧条件変更 | `入力.操作 == "空の言語"` | 1 | `出力.内容 = "なし"; 出力.案内 = "公開語なし"` | 100 LG-07/ST-09、320 R11/R15/§4.2/§5、420 A-RD04/CW04/CW06 |
| descending | 一覧条件変更 | `入力.操作 == "設定を名称降順"` | 1 | `出力.内容 = "設定降順"; 出力.案内 = "なし"` | 100 LG-07/ST-09、320 R11/R15/§4.2/§5、420 A-RD04/CW04/CW06 |
