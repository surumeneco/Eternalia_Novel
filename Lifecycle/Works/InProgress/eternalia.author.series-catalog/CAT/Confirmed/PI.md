---
cat_version: '0.3'
kind: pi
id: eternalia.author.series-catalog.pi
status: confirmed
process: eternalia.author.series-catalog
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: []
base_revision: 254b5848b00bce95e6b166fb2e5c5cd3ff5f18d1
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: シリーズ所属管理の固定ケース観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{一覧所属分離,タグ一意性,越境書込み拒否,メモ論理削除,シリーズ削除保護,所属不正} | 必須 |
| 出力.応答一致 | 送信 | 真偽 | 必須 |
| 出力.永続状態一致 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| manage | 受付 | 管理操作 |

## 制約
| 式 |
| --- |
