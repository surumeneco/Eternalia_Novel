---
kind: pi
id: eternalia.author.structured-field-validation.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.structured-field-validation
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: e85d22391e7a54ed317a3675836af07fc6cea515
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
---
# PI: 構造化入力検証の観測断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{言語と語源編集} | 必須 |
| 出力.欄別修正案内 | 送信 | 真偽 | 必須 |
| 出力.不正時送信なし | 送信 | 真偽 | 必須 |
| 出力.入力保持 | 送信 | 真偽 | 必須 |
| 出力.訂正後保存 | 送信 | 真偽 | 必須 |
| 出力.公開版維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| validate | 受付 | 入力検証 |

## 制約
| 式 |
| --- |

実認可済み言語・単語編集の日英で、文字表記と品詞名の空欄・空白のみ、参照言語なしの空白語源を観測する。拒否前後のDBと実ブラウザ入力・送信・公開版を照合し、訂正後の保存、自由記述語源と言語のみの参照を確認する。
