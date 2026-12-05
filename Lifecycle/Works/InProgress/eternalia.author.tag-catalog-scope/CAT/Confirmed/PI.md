---
cat_version: '0.3'
kind: pi
id: eternalia.author.tag-catalog-scope.pi
status: confirmed
process: eternalia.author.tag-catalog-scope
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: bf787207e4c8ebc9a0c4dc9104954c94d1087981
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 編集対象のシリーズとタグ境界

シリーズは対象設定の所属解決結果。空文字は未確定を示す。取得所属は実際に候補取得要求で指定した所属（要求なし・旧共通取得は空）、管理所属は表示した正規管理入口の所属（なし・旧共通入口は空）。候補適合は、取得成功時のマスタに属する未選択IDだけが表示されること（未確定では候補なし）。旧共通要求はシリーズ指定なしのタグ取得要求の有無。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.シリーズ | 受信 | 文字列 | 必須 |
| 出力.取得所属 | 送信 | 文字列 | 必須 |
| 出力.管理所属 | 送信 | 文字列 | 必須 |
| 出力.候補適合 | 送信 | 真偽 | 必須 |
| 出力.旧共通要求 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| load | 受付 | 所属確定 |

## 制約
| 式 |
| --- |
