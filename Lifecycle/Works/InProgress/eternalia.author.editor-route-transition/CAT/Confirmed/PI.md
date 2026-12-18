---
kind: pi
id: eternalia.author.editor-route-transition.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-route-transition
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: c953a42c97c0898d79a0bbdb717f9ce2cfe7fd53
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 編集対象遷移と保存の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{設定項目遷移} | 必須 |
| 出力.遷移中旧フォーム数 | 送信 | 整数 | 必須 |
| 出力.保存要求数 | 送信 | 整数 | 必須 |
| 出力.保存対象一致 | 送信 | 真偽 | 必須 |
| 出力.送信本文 | 送信 | 文字列 | 必須 |
| 出力.保存HTTP | 送信 | 整数 | 必須 |
| 出力.永続本文 | 送信 | 文字列 | 必須 |
| 出力.親不変 | 送信 | 真偽 | 必須 |
| 出力.公開版不変 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 独立編集 |

## 制約
| 式 |
| --- |

旧フォーム数は実ブラウザで新URLが確定し新対象の認可済み取得応答を保留している間の可視編集フォーム数。保存要求数・対象・送信本文・HTTPは新対象が表示された後の明示保存に対する実PATCHの観測。永続本文、親と公開版の不変は実DBに接続した作者APIの操作前後の比較。期待値を返すだけのtest doubleは用いない。
