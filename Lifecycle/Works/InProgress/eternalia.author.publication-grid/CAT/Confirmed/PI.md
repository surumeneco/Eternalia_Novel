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
# PI: 公開対象の確認と結果不明時の再操作

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{三件を確認,取消,競合と応答喪失,失敗分を再試行,読戻しに失敗,再読込後に確認} | 必須 |
| 出力.確認中 | 送信 | 真偽 | 必須 |
| 出力.選択行数 | 送信 | 整数 | 必須 |
| 出力.結果未確認 | 送信 | 真偽 | 必須 |
| 出力.別行日時あり | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| batch | 受付 | 公開管理操作 |

## 制約
| 式 |
| --- |
