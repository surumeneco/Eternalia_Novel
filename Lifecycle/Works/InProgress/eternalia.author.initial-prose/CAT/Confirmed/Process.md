---
cat_version: '0.3'
kind: process
id: eternalia.author.initial-prose
status: confirmed
process: eternalia.author.initial-prose
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
refs: ["eternalia.author.initial-prose.pi", "eternalia.author.initial-prose.tce"]
base_revision: e96445adc3ceb75946ce468539d7de43dfae0c4a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 作成時の概要・あらすじ・解説

320 E01/E02/E03/E11、230 §3.2、100 SR-01/02、WR-01、LG-04に従う。シリーズ・編は概要、部はあらすじ、文法は解説を名称とともに作成時に入力でき、既存のbodyに保存する。編集時も同じ意味ラベルを使う。空欄の許容、文章の既存100000文字制約、正規親経路、保存と公開の分離は維持する。文章のみを入力した段階でも未保存取消確認を行い、取り消さない選択で入力を保持する。各対象の名称・親・入力内容を作成APIに正確に渡す。章のページエディタ、文字・単語・設定項目等は変更しない。

対象は認証済み正規作成画面、四種別の入力、取消の保持、実DOMから得たPOSTと再編集の表示を観測する有限の実行ケース。API fixtureは実DBの全値・全経路の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.initial-prose.pi |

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
| 検証 | eternalia.author.initial-prose.pi/operate |
