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
base_revision: 945e18eebda6966b2eafd229834298183f8a3532
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 設定下書きの作成と更新

作成は createNode、更新は editNode へ渡す設定の下書きが対象。タグ以外の項目、所属、期待改訂は有効とする。有効列には空列も含む。重複は大文字と小文字だけが異なる同一UUIDを含み、形式不正はUUIDでない要素を含む。両方を含む場合も同じ拒否結果となる。

保存内容は返却された設定の draft.details.tagIds を復号した列と入力列を、IDを正規化して順序も含めて照合する。拒否時は実際のエラーコードと元のライブラリを確認する。未作成は対象が存在しないこと、変更前は更新前の内容・改訂を保つことを表す。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.タグ列 | 受信 | enum{有効,重複,形式不正} | 必須 |
| 出力.結果 | 送信 | enum{保存,bad-request} | 必須 |
| 出力.保存内容 | 送信 | enum{入力順,未作成,変更前} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| create | 受付 | 設定作成 |
| edit | 受付 | 設定更新 |

## 制約
| 式 |
| --- |
