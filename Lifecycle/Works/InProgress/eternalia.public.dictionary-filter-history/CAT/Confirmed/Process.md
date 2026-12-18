---
kind: process
id: eternalia.public.dictionary-filter-history
cat_version: '0.3'
status: confirmed
process: eternalia.public.dictionary-filter-history
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
base_revision: 486b779f8fee8ef767abf00cbcd628d66329fee8
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.dictionary-filter-history.pi","eternalia.public.dictionary-filter-history.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 言語内単語一覧の検索条件保持

320 R15/§4.2、100 LG-05/07/11、A-RD04/A-RD11/A-CW06の採用済み契約。所属言語のスペル・意味検索と品詞絞込の条件を保持し、単語詳細から復帰しても同じ条件と結果を確認できる。既存R22公開検索と同じURL query連動を実装判断として採用する。検索語と品詞の双方を現在の言語URLに属する条件とし、別言語の条件を混入させない。条件解除で既定一覧に戻る。同一意味における複合一致、スペル一致時の品詞制約、作者指定文字順に基づく単語順、詳細の公開意味順、非公開・他言語の除外を維持する。検索条件と公開認可は別。API/DB/カテゴリ検索の契約は変えない。以下は実HTTP/PostgreSQL/Chromium有限観測断面であり製品全境界の閉集合の証明ではない。

詳細を経た履歴復帰、再読込、条件付きURLの直接表示は同一言語内で検索語と品詞を復元する。解除時は両方を消し、異なる言語に伝播させない。検索語と品詞は入力の有無、表示行は該当する意味の有無で区別する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.public.dictionary-filter-history.pi |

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
| 単語一覧表示 | eternalia.public.dictionary-filter-history.pi/navigate |
