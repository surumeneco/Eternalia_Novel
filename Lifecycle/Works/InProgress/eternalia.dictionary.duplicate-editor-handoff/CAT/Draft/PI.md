---
cat_version: '0.3'
kind: pi
id: eternalia.dictionary.duplicate-editor-handoff.pi
status: draft
process: eternalia.dictionary.duplicate-editor-handoff
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/209
refs: []
base_revision: aafcfb5a9e8ac643eb8cf9052697b9bde462773e
semantic_contract: markdown-v2
language: ja
---
# PI: 作者編集の衝突応答処理

送信後変更は、同綴拒否対象のPOST/PATCH送信後、引継ぎの判定が完了するまでに元の編集中入力が変化した場合を指す。この条件での元入力保持は送信時の古い値への復元ではなく、変更後の最新入力を保持することである。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.dictionary.author-edit | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.経路 | 受信 | enum{新規,改名} | 必須 |
| 入力.条件 | 受信 | enum{成立,対象欠落,上限超過,遷移拒否,再取得失敗,送信後変更} | 必須 |
| 出力.画面 | 送信 | enum{元入力,衝突先,その他} | 必須 |
| 出力.意味内容一致 | 送信 | 真偽 | 必須 |
| 出力.元入力保持 | 送信 | 真偽 | 必須 |
| 出力.成功表示 | 送信 | 真偽 | 必須 |
| 出力.追加書込なし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| handle | 受付 | 同綴拒否 |

## 制約
| 式 |
| --- |
