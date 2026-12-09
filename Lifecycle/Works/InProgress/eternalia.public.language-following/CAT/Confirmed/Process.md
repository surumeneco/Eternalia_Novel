---
kind: process
id: eternalia.public.language-following
cat_version: '0.3'
status: confirmed
process: eternalia.public.language-following
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: a56aac62ea143cb489cb758a0e56848e910fca69
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.language-following.pi","eternalia.public.language-following.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 読者言語詳細の文字・後続関係

320 R16・第5回辞書設計の採用済み方向（比較可能な文字表と選択文字詳細、多数の後続関係の全文反復を避ける）を具体化する。公開済み言語の登録文字、発音、語頭・語末条件、後続先のID所属と登録順、品詞名・説明・手動順、公開文法を保持し、登録情報の捏造・下書き露出・読み取りによる書込みを行わない。比較表と選択元に隣接する単一の後続詳細を実装判断とし、文字番号により同字形の別IDを区別する。選択・切替・閉じる操作は画面内に限定し、狭幅では表内の横移動で閲覧可能とする。DB/API・文字順・関係保存形式は変更しない。以下は120文字の実HTTP/Chromium有限fixtureでの観測断面であり、任意の製品PI/能力閉集合を証明しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.public.language-following.pi |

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
| 言語詳細閲覧 | eternalia.public.language-following.pi/observe |
