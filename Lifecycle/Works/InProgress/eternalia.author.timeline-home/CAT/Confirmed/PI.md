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
# PI: 年表管理の入口と一覧の切替

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{年表を開く,出来事に切替,区分で絞込} | 必須 |
| 出力.一覧 | 送信 | enum{年代区分,出来事} | 必須 |
| 出力.追加先 | 送信 | enum{シリーズ,なし,指定区分} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| navigate | 受付 | 管理一覧移動 |

## 制約
| 式 |
| --- |
