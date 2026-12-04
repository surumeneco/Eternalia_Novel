---
cat_version: '0.3'
kind: process
id: eternalia.reader.etymology-reference
status: confirmed
process: eternalia.reader.etymology-reference
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.reader.etymology-reference.pi", "eternalia.reader.etymology-reference.tce"]
base_revision: 445027ad22501df5125abd47f93e42ed01ee308d
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 公開語義の参照語源表示

LG-06/PB-18、G14、U24、320 §4.2.1。公開元の各意味に所属する語源の個数・順序・ID・語源上の意味を維持する。参照語が登録されている語源では、公開元が保持する参照語IDを公開可否によって消さず、参照先の実効公開版の綴りを表示する。参照先が取得不能なら公開元が明示公開した語源表記を表示し、参照先の下書き・非公開本文・非公開理由を公開しない。参照先の独立した公開可否判定に従ってジャンプ先は一律404となり得る。単語単位の語源リンク以外の語源参照必須性は変更しない。公開元の下書き保存だけでは公開版を更新しない。

本Workは登録済み参照語の公開投影境界を担当する。正規ベクトルは公開元の保存済み語源表記と参照先公開綴りの異なる有効な実語源を使用し、実ライブラリの参照・公開状態・投影を検証する。公開元の各意味・語源配列順、語源表記の保存と公開境界、既存表記のない過去データ、リンク先HTTP/DOMは別途実データの回帰で確認する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.etymology-reference.pi |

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
| 語源表示 | eternalia.reader.etymology-reference.pi/read |
