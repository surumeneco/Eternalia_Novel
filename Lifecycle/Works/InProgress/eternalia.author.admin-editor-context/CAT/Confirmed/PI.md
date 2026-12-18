---
kind: pi
id: eternalia.author.admin-editor-context.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-editor-context
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
base_revision: 64ac5015b111165cf24603ff1a1fd781dd2e9b90
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 正規編集文脈の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{全種正規文脈} | 必須 |
| 出力.正規編集数 | 送信 | 整数 | 必須 |
| 出力.正規作成数 | 送信 | 整数 | 必須 |
| 出力.必要な下書きのみ | 送信 | 真偽 | 必須 |
| 出力.必要な文脈のみ | 送信 | 真偽 | 必須 |
| 出力.公開情報と改訂 | 送信 | 真偽 | 必須 |
| 出力.境界拒否 | 送信 | 真偽 | 必須 |
| 出力.非作者拒否 | 送信 | 真偽 | 必須 |
| 出力.キャッシュ時刻 | 送信 | 真偽 | 必須 |
| 出力.画面全件取得数 | 送信 | 整数 | 必須 |
| 出力.画面入力一致 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 正規編集読取 |

## 制約
| 式 |
| --- |

正規編集/作成数は実APIの正規対象/親と必要なID集合に一致した件数。下書き・文脈・公開情報・改訂の一致は独立したfixtureの保存済みデータ・型別必要値・不要キー不在と照合する。拒否は実HTTPの状態と応答、キャッシュ・時刻は実ヘッダを観測。画面全件取得数は正規編集と作成ページの実ブラウザGET、画面入力一致は保存済みの対象・親表示との一致。テストdoubleで期待結果を返さない。
