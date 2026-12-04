---
cat_version: '0.3'
kind: process
id: eternalia.author.dictionary
status: draft
process: eternalia.author.dictionary
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/165
  - https://github.com/surumeneco/Eternalia_Novel/issues/209
  - https://github.com/surumeneco/Eternalia_Novel/issues/39#issuecomment-6898199909
refs: ["eternalia.author.dictionary.pi", "eternalia.author.dictionary.tce", "eternalia.author.dictionary.relations"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
---

# Process: eternalia.author.dictionary

作者が所属言語を選択し、品詞マスタと単語の下書きを編集・保存する境界。実際の候補、識別子、名称、並び、保存結果および編集対象を観測する。公開版更新は独立操作であり、ここでの下書き編集から生じない。

本DraftはW07の採用済み差分を再配置する。全機能をこの部分仕様だけで閉包したとは扱わない。相手は実際の利用者という外部Processであり、検証用の論理サービスを捏造しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.dictionary.pi |

## 仕様状態
| ID | Domain |
| --- | --- |
| 状態.選択系列 | nullable<string> |
| 状態.選択言語 | nullable<string> |
| 状態.編集対象 | nullable<string> |
| 状態.未保存意味 | sequence<record<id:string,classId:nullable<string>,definition:string,etymologies:sequence<record<id:string,languageId:nullable<string>,wordId:nullable<string>,note:string>>>> |
| 状態.編集中品詞列 | sequence<record<id:string,name:string,description:string>> |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |
| 観測.認証役割 | 作者認証・認可 | enum{作者,非作者,未ログイン} |
| 観測.言語ID | 選択・語編集開始要求の言語ID、または現在選択中の言語として解決した実在言語ID（不在はなし） | nullable<string> |
| 観測.言語所属系列ID | 解決した言語の実所属系列 | nullable<string> |
| 観測.編集語ID | 編集開始の要求で解決した実在未削除語ID（不在はなし） | nullable<string> |
| 観測.編集語所属言語ID | 編集要求で解決した語の実所属言語 | nullable<string> |
| 観測.編集語スペル | 解決した語の保存済み下書きスペル（不在はなし） | nullable<string> |
| 観測.新規採番ID | 品詞追加を受理した場合に新規に採番された実際の安定ID | string |
| 観測.対象品詞位置 | 編集中品詞列で入力.品詞IDを実際に検索した位置（不在は-1） | integer[-1..] |
| 観測.編集語意味列 | 解決した語の保存済み下書き意味列 | sequence<record<id:string,classId:nullable<string>,definition:string,etymologies:sequence<record<id:string,languageId:nullable<string>,wordId:nullable<string>,note:string>>>> |
| 観測.保存対象ID | 保存要求で解決した実在未削除語または言語ID（新規語・不在はなし） | nullable<string> |
| 観測.保存対象所属言語ID | 保存対象が語の場合の実所属言語ID（新規語・言語・不在はなし） | nullable<string> |
| 観測.衝突語ID | 正規化した入力スペルに対し実保存状態から同綴検査で解決された実在衝突語のID（衝突なしはなし） | nullable<string> |
| 観測.衝突語下書きスペル | 拒否応答の対象IDと同じ語を再取得した実下書きスペル（取得不能はなし） | nullable<string> |
| 観測.衝突語下書き意味列 | 同じ衝突語の再取得した下書き意味列 | sequence<record<id:string,classId:nullable<string>,definition:string,etymologies:sequence<record<id:string,languageId:nullable<string>,wordId:nullable<string>,note:string>>>> |
| 観測.保存対象改訂 | 保存対象の実在下書き改訂（不在はなし） | nullable<integer> |
| 観測.参照中品詞ID列 | 選択言語の未削除語の下書き・保持公開版が実際に参照する安定品詞ID | sequence<string> |
| 観測.下書き品詞列 | 言語選択で解決した言語（その他の操作では現在選択言語）の保存済み品詞マスタ | sequence<record<id:string,name:string,description:string>> |
| 観測.下書き単語 | 同一言語の保存済み語 | sequence<record<id:string,spelling:string,deleted:boolean>> |
| 観測.保持公開単語 | 同一言語の保持公開版 | sequence<record<id:string,spelling:string,deleted:boolean>> |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |
| 作用.保存語 | 下書き単語の保存 | record<id:string,languageId:string,spelling:string,meanings:sequence<record<id:string,classId:string,definition:string,etymologies:sequence<record<id:string,languageId:nullable<string>,wordId:nullable<string>,note:string>>>>> |
| 作用.保存品詞言語ID | 品詞列が確定保存された実言語ID | string |
| 作用.保存品詞列 | 選択言語の下書きマスタの保存 | sequence<record<id:string,name:string,description:string>> |

## 起点
| ID | 由来 |
| --- | --- |
| 言語選択 | eternalia.author.dictionary.pi/select-language |
| 品詞追加 | eternalia.author.dictionary.pi/add-class |
| 品詞移動 | eternalia.author.dictionary.pi/move-class |
| 品詞名称編集 | eternalia.author.dictionary.pi/edit-class |
| 品詞保存 | eternalia.author.dictionary.pi/save-classes |
| 語編集開始 | eternalia.author.dictionary.pi/open-word |
| 語保存 | eternalia.author.dictionary.pi/save-word |

## 適用範囲
品詞候補・順序列・実際の安定IDを仕様値とし、移動可能フラグや同綴フラグを外部PIとして要求しない。意味のID・定義・品詞参照・語源を保持する。空品詞の意味上の未指定はなしで表すが、未保存入力・既存不適合値の観測に限る。保存作用に含む全意味の品詞IDは同一言語の下書きマスタに実在する必須参照であり、なし・空文字・他言語ID・不存在IDは保存不可（LG-05/11）。既存不適合値を自動消去・補完しない。語源編集の個別操作の全詳細は今回の差分外。

未形式化のEffect・Condition・外部観測関係をTCE・領域別仕様に保持する。Compilerの対応範囲に合わせて要求を削らず、正式Gateは未完了。
