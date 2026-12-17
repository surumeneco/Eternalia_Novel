---
kind: pi
id: eternalia.public.timeline-comparison-empty.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.timeline-comparison-empty
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 年表の空表示・取得失敗と再取得

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.表示条件 | 受信 | enum{公開区分なし,公開出来事なし,年未設定のみ,空の区分を選ぶ,全指定を解除,通信失敗,再取得成功} | 必須 |
| 出力.表 | 送信 | 真偽 | 必須 |
| 出力.状態表示 | 送信 | enum{区分なし,出来事なし,年なし,年あり,取得失敗} | 必須 |
| 出力.再試行可 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| compare | 受付 | 年表表示 |

## 制約
| 式 |
| --- |
