---
kind: process
id: eternalia.author.word-pos-field-validation
cat_version: '0.3'
status: confirmed
process: eternalia.author.word-pos-field-validation
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: f4674d372ec82d5329e952b265a2d372122cb0e4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.word-pos-field-validation.pi","eternalia.author.word-pos-field-validation.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 単語の品詞入力検証

100 LG-05/11、320 E10/§5、A-ED07。意味を保存する場合は所属言語の登録済み品詞IDが必須。単語作成で意味を入力しない場合は従来通り空の意味配列を許容する。未指定・無効な品詞は保存要求時に該当する選択欄を識別し、日英の修正案内と対応するエラーを表示し、入力を保持して送信を抑止する。選択可能なら当該欄へフォーカスする。空マスタ時は既存の単一案内・所属言語の管理導線を保持し、選択不能の欄へのフォーカスを強制しない。訂正後は当該エラーを解除し、明示保存で正常な意味を保存する。下書き保存・公開分離、順序、安定ID、未保存保護、既存API/DB制約を変更しない。新規APIやfieldErrors契約は追加しない。観測は実Nest/Nuxt/PostgreSQL/Chromiumの有限断面であり、製品全体のInterface/Capability閉集合の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.word-pos-field-validation.pi |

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
| 品詞入力検証 | eternalia.author.word-pos-field-validation.pi/validate |
