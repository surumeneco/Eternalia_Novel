---
kind: process
id: eternalia.reader.excerpts-history
cat_version: '0.3'
status: confirmed
process: eternalia.reader.excerpts-history
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 4e5a0bfcfc1cc54843af6f4496e8b7365b2d4846
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.reader.excerpts-history.pi", "eternalia.reader.excerpts-history.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 公開一覧の短い抜粋と検索条件の復帰

320 §2.1/§3 R22、A-CW06。公開一覧・検索結果は対象を識別できる短い抜粋を表示し、全文は詳細で閲覧する。既存の領域一覧の150字（書記素）上限をホーム、シリーズ一覧、検索結果の本文抜粋にも適用し、有効なルビの基底文字を残し、改ページ記号と行間の空白は要約に持ち込まず、書記素を分断しない。省略時は省略記号を添える。品詞・意味・所属・日時など既存の判別情報を維持する。検索語・資料種別・順序は現在のシリーズと共にURLに保存し、結果から詳細へ遷移した後の戻る操作・再読込で同じ条件と結果に復帰する。無効な種別/順序は既定へ戻し、条件解除でシリーズは変更しない。検索対象の公開本文・所属・公開判定、既存ソート・検索一致、詳細のルビ/ページ描画、API/DBは変更しない。以下は実DBと匿名ブラウザの有限の操作断面であり、全入力の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.excerpts-history.pi |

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
| 公開一覧検索確認 | eternalia.reader.excerpts-history.pi/inspect |
