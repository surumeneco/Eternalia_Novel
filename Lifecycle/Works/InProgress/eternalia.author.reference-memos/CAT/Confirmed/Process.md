---
cat_version: '0.3'
kind: process
id: eternalia.author.reference-memos
status: confirmed
process: eternalia.author.reference-memos
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.reference-memos.pi", "eternalia.author.reference-memos.tce"]
base_revision: d85e410dc692e11606b2a40ee657a4a4e8a60e8b
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 作者専用メモの共通参照

WR-04/ST-06/LG-10/TL-07、CM-02、G12/U22、A-ED09。章本文・設定・単語・出来事の編集で再利用する既存共通参照部品は、現在の編集対象のシリーズIDに対応する作者専用メモの取得経路を利用する。メモは公開コンテンツと区別し、名称・本文を検索し、選択した資料の保存済み作者専用内容を表示する。種類の全件・メモ絞込で検索可能とし、別シリーズのメモ・旧所属不明メモを混ぜない。元編集フォームの未保存内容を変更せず、参照操作で保存・公開・リンク登録を行わない。取得失敗は空件と区別し再取得可能、所属変更前の応答を反映しない。既存の設定・辞書・年表の検索・表示契約は保持する。本Workはメモ参照部品の固定ケースの実Vue/Chromium観測であり、模擬transportでの証拠。実HTTPの四編集面・認可・DBは独立結合試験、管理UI・既存レコード移行・全資料型の専用サーバー検索は別Work。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.reference-memos.pi |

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
| 資料参照 | eternalia.author.reference-memos.pi/reference |
