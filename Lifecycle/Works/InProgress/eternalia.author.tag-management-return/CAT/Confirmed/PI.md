---
cat_version: '0.3'
kind: pi
id: eternalia.author.tag-management-return.pi
status: confirmed
process: eternalia.author.tag-management-return
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: 6e6cf229958b83af20188b7ddba180db6d883671
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: タグ選択と管理復帰の観測断面

`入力.操作` はタグ管理を呼出して離脱許可により復帰する操作、未保存マスタ変更に対して離脱を取り消す操作、またはタグ候補の検索・追加・解除操作。復帰時の候補再取得が成功/失敗のどちらであるかは試験環境が与える外部条件で、復帰以外では無関係。管理呼出しは同一シリーズの正規管理を表示したこと。再取得は管理画面終了後の候補取得要求が実際に観測されること。

元入力保持は親フォームのタグ以外の入力内容・対象が操作前後で完全に等しいこと。管理時の選択適合は既選択ID列が操作前後で完全一致すること、選択操作時は検索が既選択を変えず、追加・解除が対象IDだけを変更し順序を保つこと。候補適合は未選択かつ同一シリーズの候補のID・名称・順序が正しいこと。復帰成功では新しいカタログ、失敗または取消では直前カタログ、選択操作では検索と選択除外を反映したカタログを基準とする。取得失敗は親タグ選択画面に示す。親書込なしは操作完了までに親の保存・公開要求が一切発行されないこと。位置保持は元画面のスクロール位置が復帰後に維持されること（管理表示中は背景ページ）。取消では管理内の未保存行が消えず、管理表示が継続すること。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.操作 | 受信 | enum{復帰,取消,選択} | 必須 |
| 入力.取得成功 | 受信 | 真偽 | 必須 |
| 出力.管理表示 | 送信 | 真偽 | 必須 |
| 出力.正規管理呼出 | 送信 | 真偽 | 必須 |
| 出力.再取得 | 送信 | 真偽 | 必須 |
| 出力.元入力保持 | 送信 | 真偽 | 必須 |
| 出力.選択適合 | 送信 | 真偽 | 必須 |
| 出力.候補適合 | 送信 | 真偽 | 必須 |
| 出力.取得失敗 | 送信 | 真偽 | 必須 |
| 出力.親書込なし | 送信 | 真偽 | 必須 |
| 出力.位置保持 | 送信 | 真偽 | 必須 |
| 出力.取消入力保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 編集操作 |

## 制約
| 式 |
| --- |
