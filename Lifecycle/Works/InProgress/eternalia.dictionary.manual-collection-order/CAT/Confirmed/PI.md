---
cat_version: '0.3'
kind: pi
id: eternalia.dictionary.manual-collection-order.pi
status: confirmed
process: eternalia.dictionary.manual-collection-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 56db771da08e9a38459bd39fbcac2c1cd4f713ec
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 辞書構造編集の隣接移動

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.dictionary.author-edit | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象 | 受信 | enum{文字,意味,語源} | 必須 |
| 入力.方向 | 受信 | enum{前,後} | 必須 |
| 入力.位置 | 受信 | integer[0..119] | 必須 |
| 入力.末尾位置 | 受信 | integer[0..119] | 必須 |
| 出力.移動後位置 | 送信 | integer | 必須 |
| 出力.表示位置 | 送信 | integer | 必須 |
| 出力.操作表示 | 送信 | 真偽 | 必須 |
| 出力.操作可能 | 送信 | 真偽 | 必須 |
| 出力.要素内容保持 | 送信 | 真偽 | 必須 |
| 出力.他要素順保持 | 送信 | 真偽 | 必須 |
| 出力.別配列保持 | 送信 | 真偽 | 必須 |
| 出力.更新通知 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| move | 受付 | 行移動 |

## 制約
| 式 |
| --- |
| `入力.位置 <= 入力.末尾位置` |
| `入力.対象 != "意味" or 入力.末尾位置 <= 29` |
| `入力.対象 != "語源" or 入力.末尾位置 <= 11` |
