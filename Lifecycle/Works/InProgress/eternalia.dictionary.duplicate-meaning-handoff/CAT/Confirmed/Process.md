---
cat_version: '0.3'
kind: process
id: eternalia.dictionary.duplicate-meaning-handoff
status: confirmed
process: eternalia.dictionary.duplicate-meaning-handoff
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/209
refs: ["eternalia.dictionary.duplicate-meaning-handoff.pi", "eternalia.dictionary.duplicate-meaning-handoff.tce"]
base_revision: aafcfb5a9e8ac643eb8cf9052697b9bde462773e
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 同綴衝突での意味列の未保存追加

LG-08/05/11・#209・320 §4.2.1。衝突応答を受けた作者編集から、有効な既存意味列と引継ぎ対象の意味列（各0〜30件、個々の入力IDは移行先と重複しない新規ID）を受け、未保存編集用の一つの列を返す。合計30件以下なら全件追加、超過なら一件も追加せず拒否する。既存語義の内容と相対順、引継ぎ語義の品詞・定義・語源内容と各同品詞内の相対順を保持する。実装設計として、元の既存列の各品詞の最後の位置の直後に該当する引継ぎ語義を入力順で置く。元の既存列にない品詞の引継ぎ語義は末尾に入力順で置く。異品詞間の入力全順と同品詞末尾挿入が両立しない場合は既決の挿入位置と既存相対順を優先する。返却値から観測する追加件数、保存済み元データではなく入力配列の不変性、内容・位置の一致を本境界で検査する。拒否時に返却された列は存在しない（観測上の返却件数0）。有効な入力列を扱う境界であり、無効ID・語源参照・未登録品詞等の検証、API応答・画面遷移・保存/公開不変は別境界で検証する。列内容は文字列等の非有限領域のため本TCEの件数分割から一般的な列挿入関係の形式証明を主張せず、独立の実値回帰で非連続同品詞・交差する品詞順・語源保持を確認する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.dictionary.duplicate-meaning-handoff.pi |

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
| 引継ぎ列準備 | eternalia.dictionary.duplicate-meaning-handoff.pi/prepare |
