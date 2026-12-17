---
cat_version: '0.3'
kind: pi
id: eternalia.author.timeline-year-editor.pi
status: confirmed
process: eternalia.author.timeline-year-editor
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 作者年表入力の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{初回基準作成,基準区分編集,区分新規0,出来事新規負年,区分編集負年,出来事編集0,出来事未設定,区分相対年欠損,不正小数,不正範囲,年数のみ未保存} | 必須 |
| 出力.年と所属表示 | 送信 | 真偽 | 必須 |
| 出力.書込み契約 | 送信 | 真偽 | 必須 |
| 出力.入力保護 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| edit | 受付 | 編集入力 |

## 制約
| 式 |
| --- |

初回基準作成と基準区分編集ではR=0を読取り値とし、書込み後も同じ基準ID/基準年（初回は新ID）が保持される。区分新規0は非基準の同年区分とする。区分相対年欠損では保存要求なし・欄別エラー・入力保持。年表示一致には基準区分名と年数、内部共通年ラベルの非表示を含む。
