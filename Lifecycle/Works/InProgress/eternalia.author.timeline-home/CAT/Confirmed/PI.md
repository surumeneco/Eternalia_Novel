---
kind: pi
id: eternalia.author.timeline-home.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.timeline-home
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 年表管理の観測断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{年表管理} | 必須 |
| 出力.直接一覧入口 | 送信 | 真偽 | 必須 |
| 出力.年代区分一覧 | 送信 | 真偽 | 必須 |
| 出力.出来事一覧 | 送信 | 真偽 | 必須 |
| 出力.一覧切替 | 送信 | 真偽 | 必須 |
| 出力.書込みなし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 検証 |

## 制約
| 式 |
| --- |

年列の観測は同一シリーズの下書き基準年代区分名・換算年を含み、擬似的な共通年名称を表示しないことを確認する。
