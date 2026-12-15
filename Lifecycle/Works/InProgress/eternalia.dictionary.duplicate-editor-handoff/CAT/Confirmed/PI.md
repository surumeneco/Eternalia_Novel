---
cat_version: '0.3'
kind: pi
id: eternalia.dictionary.duplicate-editor-handoff.pi
status: confirmed
process: eternalia.dictionary.duplicate-editor-handoff
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/209
refs: []
base_revision: aafcfb5a9e8ac643eb8cf9052697b9bde462773e
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 作者編集の衝突応答処理

各入力条件は、既に同綴拒否が返った操作についての環境・入力の区別であり、実装の成功・失敗判定そのものを入力しない。成立は有効な同一言語衝突先・非空の引継ぎ意味・読取と遷移の許可、空意味は同条件で引継ぎ意味が空、対象欠落は初回取得不能、対象不適格は別言語・別シリーズ・自己・削除済み・衝突解消による不適格な取得結果を指す。構造参照不正は意味/語源構造または品詞・語源参照の不正、意味外変更は改名の送信前に元語の意味以外の未保存変更が存在する場合。送信後変更は、同綴拒否対象のPOST/PATCH送信後、引継ぎの判定が完了するまでに元の編集中入力が変化した場合を指す。この条件での元入力保持は送信時の古い値への復元ではなく、変更後の最新入力を保持することである。

復旧拒否後再試行は、移行先再取得が失敗し初回の元画面への復帰遷移が拒否され、利用者が提示された復旧操作を実行し、その後の環境の遷移・取得が正常である断面。出力.画面・出力.元入力保持は再試行後の実画面・入力、出力.復旧操作提示は初回復帰拒否後に復旧操作が可視・操作可能であったことを観測する。この観測を行わない他の断面では出力.復旧操作提示を不在とする。 `handoff-result` は同一の同綴拒否処理から作者編集へ返る既存観測断面を表す提供操作であり、新しい製品APIや別実行を要求しない。出力.失敗表示は当該失敗理由と元入力を保持する旨の明示、出力.成功表示は実際の移行と未保存追加または追加なしの事実に対応する案内。意味内容一致は移行時の既存意味保持と追加結果の一致（空意味なら既存値不変）、元入力保持は元画面での入力値の一致であり、失敗表示のみから推定しない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.dictionary.author-edit | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.経路 | 受信 | enum{新規,改名} | 必須 |
| 入力.条件 | 受信 | enum{成立,空意味,対象欠落,対象不適格,上限超過,構造参照不正,遷移拒否,再取得失敗,復旧拒否後再試行,送信後変更,意味外変更} | 必須 |
| 出力.画面 | 送信 | enum{元入力,衝突先,その他} | 必須 |
| 出力.意味内容一致 | 送信 | 真偽 | 必須 |
| 出力.元入力保持 | 送信 | 真偽 | 必須 |
| 出力.成功表示 | 送信 | 真偽 | 必須 |
| 出力.失敗表示 | 送信 | 真偽 | 必須 |
| 出力.復旧操作提示 | 送信 | 真偽 | 任意 |
| 出力.追加書込なし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| handle | 受付 | 同綴拒否 |
| handoff-result | 提供 | 同綴拒否 |

## 制約
| 式 |
| --- |
| `not (入力.経路 == "新規" and 入力.条件 == "意味外変更")` |
