---
cat_version: '0.3'
kind: pi
id: eternalia.author.dictionary-home-grid.pi
status: confirmed
process: eternalia.author.dictionary-home-grid
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
refs: []
base_revision: 79cf78961f7d89bcb7968c8b9b2c352987672883
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 辞書管理の表示・経路観測

同一シリーズに順序・使用時期の異なる二言語、別シリーズに一言語を含む認証済みfixtureで、実ホームページとグリッドDOMを観測する。正規一覧・追加・編集・単語/文法管理のhrefを照合し、読取りのみを観測する。fixtureは全データの証明ではない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{辞書管理} | 必須 |
| 出力.言語一覧適合 | 送信 | 真偽 | 必須 |
| 出力.使用時期適合 | 送信 | 真偽 | 必須 |
| 出力.正規導線適合 | 送信 | 真偽 | 必須 |
| 出力.書込みなし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 表示 |

## 制約
| 式 |
| --- |
