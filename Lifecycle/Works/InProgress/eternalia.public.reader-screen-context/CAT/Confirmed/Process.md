---
kind: process
id: eternalia.public.reader-screen-context
cat_version: '0.3'
status: confirmed
process: eternalia.public.reader-screen-context
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 5bf820001df22824a243f5d9e645f9df8ca09a42
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.reader-screen-context.pi", "eternalia.public.reader-screen-context.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 読者画面の必要範囲取得

230 §5・310 §5.1・100 PB-02/03/05/06/10–19・320の読者画面要件に従う。シリーズホームは既存個別読取。領域一覧は公開版の対象祖先・一覧対象・集約に必要な子孫の名称/日時/順序、設定検索用の公開項目本文、辞書の公開品詞・綴り/意味、文法名に限定。年表一覧は年代区分・出来事の公開名称・年・順序と、R19の識別に必要な公開出来事概要に限定。区分内年と共通年の対応、同年の複数出来事、空セル、未換算の別掲、区分選択を保持する。概要未入力なら空の説明面を作らず、長文は既存のルビ・Unicodeを壊さない短文抜粋で表示し、全文は詳細に委ねる。下書き・非公開・予約・別シリーズの概要を転送しない。個別詳細は対象の公開本文/詳細、祖先名、設定項目本文・文法名・年代区分の出来事年、章の前後リンクに必要な公開ストーリー階層のメタデータのみ。実効公開判定、公開版の所属と順序、時刻、語源・関連、検索・表示・正規経路・再検証の意味を保持する。誤所属、未公開、予約、削除、不存在は一律404。新しい画面専用APIの物理パスは実装判断。既存個別/ツリー/新着/検索API・DBスキーマ・書込は不変。以下は実HTTP/SQL/Chromiumの有限fixture観測断面であり、任意入力の製品PI全体や能力閉集合を証明しない。

公開された章・年表と、非公開・公開前・別シリーズの指定を区別する。章では本文と同じ作品内のナビゲーション、年表では公開区分と出来事だけを返す。全経路のSQL・投影項目とブラウザの表示は実接続検査で照合する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.public.reader-screen-context.pi |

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
| 公開資料を開く | eternalia.public.reader-screen-context.pi/read |
