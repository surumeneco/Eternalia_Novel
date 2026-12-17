---
kind: process
id: eternalia.author.preset-limit-feedback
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
refs: ["eternalia.author.preset-limit-feedback.pi", "eternalia.author.preset-limit-feedback.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: カテゴリ設定項目プリセットの上限理由

320 §2.4 RepeatCollection・§5「件数上限」、100 ST-03、420 A-CW05/A-LC05、既存Confirmedの30件上限を対象とする。上限30件は変更しない。30件で追加不可の場合は追加操作の直近に対象と上限30件の理由を表示する。29件に削除して追加可能に戻ると理由を非表示にし、再追加で30件になれば再表示する。日本語・英語のUIで同じ意味を表示する。既存の名称・本文と順序、保存済み入力、作成時だけ複製する契約を維持する。既存の追加位置、保存・API・DBの方式は変更しない。

編集時に後続の追加可否を左右するのは現在の行数。追加は空の末尾行を作り、削除は対象行だけを除く。上限の追加ボタンと空一覧の削除は操作できない。未保存の編集で保存版は更新しない。件数と操作可否は画面から取得し、存続する入力の内容と順序、保存版は別に照合する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.preset-limit-feedback.pi |

## 仕様状態
| ID | Domain |
| --- | --- |
| 状態.件数 | 整数[0..30] |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 行編集 | eternalia.author.preset-limit-feedback.pi/edit |
