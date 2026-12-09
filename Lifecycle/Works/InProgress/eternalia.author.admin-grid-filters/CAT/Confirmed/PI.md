---
kind: pi
id: eternalia.author.admin-grid-filters.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-grid-filters
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
base_revision: cfb628dc02e0ce9671d00ccc97003bcffabdae7a
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 管理一覧検索の観測断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{全種管理一覧} | 必須 |
| 出力.名称検索画面数 | 送信 | 整数 | 必須 |
| 出力.解除画面数 | 送信 | 整数 | 必須 |
| 出力.日時種類数 | 送信 | 整数 | 必須 |
| 出力.作成時刻維持 | 送信 | 真偽 | 必須 |
| 出力.旧記録と投影 | 送信 | 真偽 | 必須 |
| 出力.片側範囲 | 送信 | 真偽 | 必須 |
| 出力.条件併用 | 送信 | 真偽 | 必須 |
| 出力.逆転範囲 | 送信 | 真偽 | 必須 |
| 出力.作者境界とデータ保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 管理一覧検索 |

## 制約
| 式 |
| --- |

名称検索・解除画面数は実DOMで正しい単一対象/0件/復帰が観測できた件数。日時種類数は既知の独立した3行の時刻とJST入力の一致件数。片側・複合・逆転は実DOMと既知fixtureの行集合比較。作成時刻と旧欠損は実DB/作者HTTP、新規作成と公開操作で観測。作者境界とデータ保持は匿名HTTP拒否、対象所属と検索前後の実保存値で照合する。DBは隔離された使い捨てfixture。
