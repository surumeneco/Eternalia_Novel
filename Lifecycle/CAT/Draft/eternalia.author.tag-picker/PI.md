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
# PI: タグ選択・管理復帰と未保存バッファの保全

取得成功は同一シリーズの作者用Tag APIから得た応答である。応答のシリーズは要求開始時の対象を表す。候補は選択済みを含む同一シリーズのマスタ集合のIDであり、検索・選択済み除外前の値。旧候補は現編集中シリーズの候補に限定する。編集中データはタグ選択集合を除いた親フォームの保存前データ（改訂情報を含む）であり、タグ候補一覧ではない。タグ選択集合の比較はIDの集合として行い、復帰・再取得で元の表示順も維持する。

選択操作の入力は画面が受付可能な操作に限定する。タグ追加は同一シリーズの未選択候補、解除は選択済みタグのみを対象とする。管理の復帰許可・取消は既存マスタ管理の離脱確認結果である。取得結果は候補再取得の操作時のみ意味を持つ。タグの追加・解除時に選択集合以外の編集項目・候補・管理表示を変更しない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{再取得,管理呼出,復帰取消,復帰許可,追加,解除} | 必須 |
| 入力.管理表示 | 受信 | 真偽 | 必須 |
| 入力.取得失敗 | 受信 | 真偽 | 必須 |
| 入力.対象タグ | 受信 | 文字列 | 必須 |
| 入力.シリーズ | 受信 | 文字列 | 必須 |
| 入力.応答シリーズ | 受信 | 文字列 | 必須 |
| 入力.取得結果 | 受信 | enum{成功,失敗} | 必須 |
| 入力.編集データ | 受信 | json-object | 必須 |
| 入力.選択タグ | 受信 | 集合<文字列> | 必須 |
| 入力.旧候補 | 受信 | 集合<文字列> | 必須 |
| 入力.最新候補 | 受信 | 集合<文字列> | 必須 |
| 出力.編集データ | 送信 | json-object | 必須 |
| 出力.選択タグ | 送信 | 集合<文字列> | 必須 |
| 出力.管理表示 | 送信 | 真偽 | 必須 |
| 出力.候補 | 送信 | 集合<文字列> | 必須 |
| 出力.取得失敗 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | タグ操作 |

## 制約
| 式 |
| --- |
