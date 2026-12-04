---
cat_version: '0.3'
kind: process
id: eternalia.author.reference-domains
status: confirmed
process: eternalia.author.reference-domains
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.reference-domains.pi", "eternalia.author.reference-domains.tce"]
base_revision: 18213ed7784434aa7b95c1263f9620577fcd4363
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.author.reference-domains

章・設定・単語・出来事の編集面で共通参照パネルを利用でき、同一シリーズの設定・辞書・年表の資料を検索・選択・閲覧できる。出来事は年代区分と年、単語は所属言語・品詞・意味を識別できる。参照操作だけで編集中の入力を破棄・保存せず、他シリーズを混入させない。このWorkは既存のノード3領域のみを扱う。作者メモの参照はシリーズ所属・マスタの独立Workが前提であり未完のまま保持する。

根拠: 100 WR-04/ST-06/LG-10/TL-07、320 §4.1/E04/E07/E10/E13、420 A-ED09（部分）。以下は実在する保存済みシリーズと公開・作者データを持つ独立の試験フィクスチャによる各要求断面を対象とする。取得失敗・不存在・非公開・匿名など必要な状態は実際のHTTPとブラウザ観測から判定する。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.reference-domains.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 文脈表示 | eternalia.author.reference-domains.pi/open |
