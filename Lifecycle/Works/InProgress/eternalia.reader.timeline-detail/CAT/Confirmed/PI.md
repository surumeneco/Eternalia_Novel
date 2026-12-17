---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-detail.pi
status: confirmed
process: eternalia.reader.timeline-detail
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 公開年表の詳細と見つからない資料

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{区分既知,基準不整合,出来事負年,出来事零年,出来事年欠損,誤経路,通信失敗} | 必須 |
| 出力.区分内年 | 送信 | 文字列 | 必須 |
| 出力.基準年 | 送信 | 文字列 | 必須 |
| 出力.区分リンク | 送信 | 真偽 | 必須 |
| 出力.出来事リンク数 | 送信 | 整数 | 必須 |
| 出力.不可視 | 送信 | 真偽 | 必須 |
| 出力.取得失敗 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| show | 受付 | 詳細表示 |

## 制約
| 式 |
| --- |
