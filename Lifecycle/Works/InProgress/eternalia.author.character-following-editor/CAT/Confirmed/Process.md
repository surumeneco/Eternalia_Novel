---
kind: process
id: eternalia.author.character-following-editor
cat_version: '0.3'
status: confirmed
process: eternalia.author.character-following-editor
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 20beb1d3b00e36a892633d860e87eb017749e449
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.character-following-editor.pi","eternalia.author.character-following-editor.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 言語文字の後続関係編集

320 E09/§4.2・RepeatCollection、230辞書、420 A-LC02/03。120文字×120文字の関係を全展開せず、文字・発音・語頭/語末・順序を比較可能な一覧と選択文字の後続関係の編集面を分離する。行+詳細案を採用し、ネイティブ表の選択行直後に単一関係編集面を置く具体実装判断。最大120個の後続チェック欄、同じグリフでも行番号で対象を識別、選択・編集・順序変更後も文字IDに従って後続先と未保存値を維持する。自己後続は許容し、削除文字への参照だけを既存契約に従って除去。追加先固定/末尾、上限理由、手動順、品詞編集、API/DB/公開版分離は維持。狭幅では既存表内横スクロールと詳細の折返しを利用する。具体的な表寸法・配置は実装選択で、ユーザー視覚受入ではない。PIは実ブラウザ断面で全境界閉集合の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.character-following-editor.pi |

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
| 後続関係編集 | eternalia.author.character-following-editor.pi/observe |
