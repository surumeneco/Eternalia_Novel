---
cat_version: '0.3'
kind: pi
id: eternalia.author.tag-picker.pi
status: draft
process: eternalia.author.tag-picker
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: []
base_revision: 21804af5bcddc7aa183fc02ccdb5b67b5cd11e10
semantic_contract: markdown-v2
language: ja
---
# PI: タグ候補再取得と未保存バッファの保全

取得成功は同一シリーズの作者用Tag APIから得た応答である。応答のシリーズは要求開始時の対象を表す。旧候補は現編集中シリーズの候補に限定する。編集中データは親フォームの保存前データ（改訂情報を含む）であり、タグ候補一覧ではない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.シリーズ | 受信 | 文字列 | 必須 |
| 入力.応答シリーズ | 受信 | 文字列 | 必須 |
| 入力.取得結果 | 受信 | enum{成功,失敗} | 必須 |
| 入力.編集データ | 受信 | json-object | 必須 |
| 入力.選択タグ | 受信 | 列<文字列> | 必須 |
| 入力.旧候補 | 受信 | 列<文字列> | 必須 |
| 入力.最新候補 | 受信 | 列<文字列> | 必須 |
| 出力.編集データ | 送信 | json-object | 必須 |
| 出力.選択タグ | 送信 | 列<文字列> | 必須 |
| 出力.候補 | 送信 | 列<文字列> | 必須 |
| 出力.取得失敗 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| refresh | 受付 | 候補再取得完了 |

## 制約
| 式 |
| --- |
