---
kind: pi
id: eternalia.author.grid-scroll.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-scroll
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 9283f520169e2e6951f5c918462fc813aa415acc
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 管理一覧の狭幅キーボード操作観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{狭幅表操作} | 必須 |
| 出力.表内横移動 | 送信 | 真偽 | 必須 |
| 出力.領域フォーカス | 送信 | 真偽 | 必須 |
| 出力.領域名 | 送信 | 真偽 | 必須 |
| 出力.編集到達 | 送信 | 真偽 | 必須 |
| 出力.ページ横はみ出しなし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 検証 |

## 制約
| 式 |
| --- |
