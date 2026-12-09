---
cat_version: '0.3'
kind: process
id: eternalia.dictionary.character-rank-order
status: confirmed
process: eternalia.dictionary.character-rank-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.dictionary.character-rank-order.pi", "eternalia.dictionary.character-rank-order.tce"]
base_revision: e071085115f0f9ecbe5d05e2530095440558637a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 言語固有の文字の前後関係

LG-07/G08・320 R15/A13。作者指定の文字列は言語ごとに独立する。文字同士の前後関係は所属言語の有効な文字配列における位置の昇順である。単語の作成順・品詞順・OSロケールでこの関係を上書きしない。本境界は同一言語内の登録済み文字の比較を担当する。読者は公開済み言語の文字列、作者は下書き文字列を用いる。語の順序は語頭から文字の前後関係を比較し、同じ接頭辞なら短い語を先にする。複数コードポイント文字の区切りと未登録文字の扱いは実装設計として別の回帰で確認する。120文字上限は既存の登録制約。全語列・画面・公開版切替をこの単一境界の形式検証済みとはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.dictionary.character-rank-order.pi |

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
| 文字比較 | eternalia.dictionary.character-rank-order.pi/compare |
