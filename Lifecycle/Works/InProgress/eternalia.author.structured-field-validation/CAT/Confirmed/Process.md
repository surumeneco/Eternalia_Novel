---
kind: process
id: eternalia.author.structured-field-validation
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
refs: ["eternalia.author.structured-field-validation.pi","eternalia.author.structured-field-validation.tce"]
decision_ref: https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
---
# Process: 構造化入力検証

100 LG-02/05/06/11、320 §5、400 R-13/AC-08/09、A-ED07。既存サーバー制約に従い文字の表記・品詞名は空欄または空白のみを拒否する。語源は参照言語または空白でない説明が必要である。保存要求時に該当欄を識別し、日英で修正案内とエラー関連付け・フォーカスを提供し、入力を保持して不正送信を抑止する。訂正後はエラーを解除して明示保存する。自由記述語源・言語のみの参照、空の意味配列、順序・安定ID・公開版分離・既存API/DB制約を変更しない。観測は実Nest/Nuxt/PostgreSQL/Chromiumの有限断面で、製品全体のInterface/Capability閉集合の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.structured-field-validation.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 入力検証 | eternalia.author.structured-field-validation.pi/validate |
