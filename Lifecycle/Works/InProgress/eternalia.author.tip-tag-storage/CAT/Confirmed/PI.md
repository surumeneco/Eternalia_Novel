---
cat_version: '0.3'
kind: pi
id: eternalia.author.tip-tag-storage.pi
status: confirmed
process: eternalia.author.tip-tag-storage
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: 7158816b07e440432b1490359ab86dc45bcb886a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 設定下書きのタグID列

作成順・更新順は各操作の結果に含まれるタグID列と入力順の一致を指す。重複拒否・形式拒否はそれぞれ同じIDを重ねた入力と規定形式を外れたIDの入力で下書きの変更を受け付けないことを示す。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{保存} | 必須 |
| 出力.作成順 | 送信 | 真偽 | 必須 |
| 出力.更新順 | 送信 | 真偽 | 必須 |
| 出力.重複拒否 | 送信 | 真偽 | 必須 |
| 出力.形式拒否 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 設定タグ保存 |

## 制約
| 式 |
| --- |
