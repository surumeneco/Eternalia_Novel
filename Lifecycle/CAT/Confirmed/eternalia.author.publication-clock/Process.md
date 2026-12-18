---
cat_version: '0.3'
kind: process
id: eternalia.author.publication-clock
status: confirmed
process: eternalia.author.publication-clock
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.publication-clock.pi", "eternalia.author.publication-clock.tce"]
base_revision: ca37e6a8bc9baf17bffa4cb756a03e5f1c51fa08
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.author.publication-clock

公開管理の状態判定はサーバーの権威時刻を基準にし、ブラウザ時計のずれに依存しない。予約の期限到達に応じて表示と実効状態による絞込を再評価する。公開版なし、自身非公開、日時未設定、祖先遮断、自身予約、閲覧可能の順に判定し、祖先遮断理由には対象を示す。正常接続で時刻が進む断面を検証する。

根拠: 230 §3・5、320 §2.4・§4.3、420 A-PB06。以下は実在する保存済みシリーズについて、正常取得と認証条件を満たす閲覧断面（ヘッダーでは匿名読者と作者の各文脈）を対象とする。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.publication-clock.pi |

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
| 文脈表示 | eternalia.author.publication-clock.pi/open |
