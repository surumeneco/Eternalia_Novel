---
cat_version: '0.3'
kind: process
id: eternalia.reader.availability
status: confirmed
process: eternalia.reader.availability
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.reader.availability.pi", "eternalia.reader.availability.tce"]
base_revision: 18213ed7784434aa7b95c1263f9620577fcd4363
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.reader.availability

公開シリーズ一覧は取得失敗を明示し、再試行を可能にし、正常0件と区別する。シリーズ・領域・詳細・年表の公開ページでは通信・サーバー障害を非公開・不存在と混同せず、安全な再試行を提供する。非公開と不存在・不正経路は同一の安全な表示とし、再取得中や失敗後に古い名称や本文をパンくずや内容として残さない。

根拠: 320 R03/R04/R05/§5、420 A-RD01/06/07。以下は実在する保存済みシリーズと公開・作者データを持つ独立の試験フィクスチャによる各要求断面を対象とする。取得失敗・不存在・非公開・匿名など必要な状態は実際のHTTPとブラウザ観測から判定する。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.availability.pi |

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
| 文脈表示 | eternalia.reader.availability.pi/open |
