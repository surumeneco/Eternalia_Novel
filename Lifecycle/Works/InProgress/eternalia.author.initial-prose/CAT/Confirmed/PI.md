---
cat_version: '0.3'
kind: pi
id: eternalia.author.initial-prose.pi
status: confirmed
process: eternalia.author.initial-prose
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
refs: []
base_revision: e96445adc3ceb75946ce468539d7de43dfae0c4a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 四種の正規作成と編集の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{初期文章} | 必須 |
| 出力.系列概要 | 送信 | 真偽 | 必須 |
| 出力.編概要 | 送信 | 真偽 | 必須 |
| 出力.部梗概 | 送信 | 真偽 | 必須 |
| 出力.文法解説 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 検証 |

## 制約
| 式 |
| --- |
