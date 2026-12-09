---
cat_version: '0.3'
kind: process
id: eternalia.dictionary.manual-collection-order
status: confirmed
process: eternalia.dictionary.manual-collection-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.dictionary.manual-collection-order.pi", "eternalia.dictionary.manual-collection-order.tce"]
base_revision: 56db771da08e9a38459bd39fbcac2c1cd4f713ec
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 辞書の文字・意味・語源の手動順序変更

LG-02/05/11、G08、320 §4.2.1。作者の編集入力において、所属する一つの文字列・意味列・当該意味の語源列の順序を任意に設定できる。実装設計として既存品詞マスタと同じ隣接移動（上/下）を採用する。先頭から上・末尾から下は表示するが無効。対象行のIDで同じ実体を保持し、移動先とだけ位置を交換し、他行の相対順、文字の音韻参照、品詞参照、意味に属する語源、他の意味の語源を変更しない。編集操作は下書き入力の更新通知であり、保存・公開を実行しない。画面の表示位置も更新通知の実際の配列位置に一致する。入力は現在選択可能な実在行（0始まり位置、末尾位置、所属列）であり空列では移動起点がない。上限は既存文字120・意味30・語源12であり変更しない。単語一覧のスペル順・品詞マスタの既存動作を維持する。保存・再取得・公開分離と実DB/読者表示、フォーカス保持は独立した実ブラウザ回帰でも確認する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.dictionary.manual-collection-order.pi |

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
| 行移動 | eternalia.dictionary.manual-collection-order.pi/move |
