---
kind: pi
id: eternalia.author.publication-grid.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-grid
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 0f39fd4373fbbacbd57a36b8df0838d4a08c9b4b
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 公開管理画面の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{同系列と混在結果} | 必須 |
| 出力.同系列表 | 送信 | 真偽 | 必須 |
| 出力.資料種別と日時絞込 | 送信 | 真偽 | 必須 |
| 出力.日時順 | 送信 | 真偽 | 必須 |
| 出力.範囲逆転 | 送信 | 真偽 | 必須 |
| 出力.狭幅表操作 | 送信 | 真偽 | 必須 |
| 出力.非表示選択明示 | 送信 | 真偽 | 必須 |
| 出力.取消保持 | 送信 | 真偽 | 必須 |
| 出力.対象固定 | 送信 | 真偽 | 必須 |
| 出力.部分結果 | 送信 | 真偽 | 必須 |
| 出力.不明再試行保護 | 送信 | 真偽 | 必須 |
| 出力.失敗のみ再試行 | 送信 | 真偽 | 必須 |
| 出力.別行日時保持 | 送信 | 真偽 | 必須 |
| 出力.読戻し失敗保護 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| manage | 受付 | 公開管理 |

## 制約
| 式 |
| --- |
