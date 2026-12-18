---
cat_version: '0.3'
kind: pi
id: eternalia.author.setting-section-editor.pi
status: confirmed
process: eternalia.author.setting-section-editor
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: 42ab968eb1f77a13cff2b10580ac02e8379b0346
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: プリセットと設定項目のUI観測

条件はカテゴリ作成から設定作成・項目一覧・項目作成・親編集への復帰までの一連操作、またはプリセットのみ／項目本文のみの未保存入力での離脱取消操作。表示適合は所属名・自身の設定項目一覧の実DOM比較。入力保持はプリセット/本文のみの未保存取消前後、設定作成時の既存入力、独立項目編集の保持。書込み適合は表示・取消では親子書込みなし、明示作成では一件の正しいPOST、複製した項目名・本文・順序の一致、公開要求なし。導線適合は新規の正規編集先、既存項目の独立編集/追加、親設定への復帰と未保存離脱取消をDOM・ナビゲーションで観測する。未発生の断面は書込みなし・不変で照合する。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{設定作成編集一連操作,未保存離脱取消} | 必須 |
| 出力.表示適合 | 送信 | 真偽 | 必須 |
| 出力.入力保持 | 送信 | 真偽 | 必須 |
| 出力.書込み適合 | 送信 | 真偽 | 必須 |
| 出力.導線適合 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 編集操作 |

## 制約
| 式 |
| --- |
