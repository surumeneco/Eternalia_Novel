---
kind: pi
id: eternalia.author.grid-information.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-information
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: f62558b2b8d46f1031d0655c4bb61c7cef725492
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 管理一覧の観測断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{管理一覧} | 必須 |
| 出力.カテゴリ件数 | 送信 | 真偽 | 必須 |
| 出力.設定タグ検索 | 送信 | 真偽 | 必須 |
| 出力.単語意味品詞 | 送信 | 真偽 | 必須 |
| 出力.単語条件検索 | 送信 | 真偽 | 必須 |
| 出力.書込みなし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 検証 |

## 制約
| 式 |
| --- |
