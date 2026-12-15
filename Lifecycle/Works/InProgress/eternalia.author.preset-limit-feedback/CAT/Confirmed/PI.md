---
kind: pi
id: eternalia.author.preset-limit-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.preset-limit-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/8dd33599c4165d002d97e4534220ca2d1d0442a4/Lifecycle/Works/InProgress/eternalia.author.preset-row-identity/CAT/Confirmed/Process.md
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 8dd33599c4165d002d97e4534220ca2d1d0442a4
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: プリセット件数上限の実画面観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.対象断面 | 受信 | enum{プリセット上限と解除} | 必須 |
| 出力.上限理由 | 送信 | 真偽 | 必須 |
| 出力.削除後の解除 | 送信 | 真偽 | 必須 |
| 出力.再追加の理由 | 送信 | 真偽 | 必須 |
| 出力.既存入力保持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 上限表示確認 |

## 制約
| 式 |
| --- |

日本語320px、英語1280px。保存済み30行を編集画面で読み込み、実際の追加ボタンと理由表示、削除後29行、再追加後30行、存続行と保存済み配列を観測する。理由は追加操作の近傍に対象と数を表示する。観測値は実DOM及びHTTP応答から独立に取得する。
