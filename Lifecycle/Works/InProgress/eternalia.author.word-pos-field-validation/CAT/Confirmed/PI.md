---
kind: pi
id: eternalia.author.word-pos-field-validation.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.word-pos-field-validation
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: f4674d372ec82d5329e952b265a2d372122cb0e4
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 品詞未指定時の入力検証の観測断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{単語作成と意味編集} | 必須 |
| 出力.欄別修正案内 | 送信 | 真偽 | 必須 |
| 出力.不正時送信なし | 送信 | 真偽 | 必須 |
| 出力.入力保持 | 送信 | 真偽 | 必須 |
| 出力.訂正後保存 | 送信 | 真偽 | 必須 |
| 出力.公開版維持 | 送信 | 真偽 | 必須 |
| 出力.空意味許容 | 送信 | 真偽 | 必須 |
| 出力.空マスタ案内 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| validate | 受付 | 品詞入力検証 |

## 制約
| 式 |
| --- |

実認可済み作成・編集を日英で観測。登録済み言語の作成時意味あり品詞なし、既存2意味の第2意味のみ品詞なし、訂正後保存、空の意味配列作成、空マスタの管理案内。拒否前後のDBと実ブラウザ入力・送信・公開版を照合する。空マスタ時の管理先は既存正規リンクとする。
