---
kind: pi
id: eternalia.author.draft-updated-time.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.draft-updated-time
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
base_revision: df333c72c1c91824e4e50c8ae15854a0d328283b
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 既存公開版を持つ章の妥当な下書き保存

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.保存時刻 | 受信 | 整数[0..8640000000000000] | 必須 |
| 入力.既存公開版更新時刻 | 受信 | 整数[0..8640000000000000] | 必須 |
| 出力.下書き更新日時 | 送信 | 整数[0..8640000000000000] | 必須 |
| 出力.公開版更新日時 | 送信 | 整数[0..8640000000000000] | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| save | 受付 | 保存 |

## 制約
| 式 |
| --- |
