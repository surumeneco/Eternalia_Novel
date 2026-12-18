---
cat_version: '0.3'
kind: pi
id: eternalia.author.tag-selection-order.pi
status: confirmed
process: eternalia.author.tag-selection-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: ea595e1a8b5bf7a76603653e04afb2fe3144644b
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 設定・メモの選択順と明示保存

設定・メモは同じシリーズで、タグ名が異なる有効なマスタを使う。選択順と表示順を区別できるようマスタの並びに依存しない操作を行う。追加は未選択IDを既存列末尾に一度だけ加えられたこと、残順は途中の選択を解除して残りの相対順を維持したこと、再追加は解除IDが末尾へ移ったこと。入力保持はタイトルと本文の未保存入力を保ち明示保存まで親へ書き込まないこと。保存順と再表示は、それぞれ保存先のID列・再度開いた画面の項目列と操作順との一致を表す。候補分離は選択済み・他シリーズのタグを候補に含めないこと。

公開名順は明示公開後に作者の選択順でタグ名が公開され、内部タグIDを公開しないこと。未公開保護は下書き保存後の従来の公開内容の維持。メモ非公開は匿名で作者用メモを取得できないこと。これらは観測上の関係で、製品APIに成否フラグの送信を求めない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.編集先 | 受信 | enum{設定,メモ} | 必須 |
| 入力.操作 | 受信 | enum{末尾追加,途中解除,再追加,保存,再表示} | 必須 |
| 出力.表示列 | 送信 | enum{追加後,解除後,再追加後} | 必須 |
| 出力.保存列 | 送信 | enum{変更前,選択順} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| edit | 受付 | タグ編集 |

## 制約
| 式 |
| --- |
