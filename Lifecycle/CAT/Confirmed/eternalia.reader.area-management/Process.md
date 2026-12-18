---
cat_version: '0.3'
kind: process
id: eternalia.reader.area-management
status: confirmed
process: eternalia.reader.area-management
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.reader.area-management.pi", "eternalia.reader.area-management.tce"]
base_revision: 18213ed7784434aa7b95c1263f9620577fcd4363
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.reader.area-management

読者ページの認証済み作者向け管理導線は表示対象に対応する。シリーズ自身の詳細ではシリーズ編集、ストーリー・設定・辞書・年表の領域トップでは同一シリーズ・同一領域の管理ホームへ導く。子項目の個別編集導線は変更しない。匿名読者に作者専用導線を表示しない。

根拠: 200 §6、320 R05/R06/R10/R14/R19、420 A-RD09。以下は実在する保存済みシリーズと公開・作者データを持つ独立の試験フィクスチャによる各要求断面を対象とする。取得失敗・不存在・非公開・匿名など必要な状態は実際のHTTPとブラウザ観測から判定する。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.area-management.pi |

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
| 文脈表示 | eternalia.reader.area-management.pi/open |
