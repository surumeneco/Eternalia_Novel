---
cat_version: '0.3'
kind: process
id: eternalia.reader.setting-sections
status: confirmed
process: eternalia.reader.setting-sections
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.reader.setting-sections.pi", "eternalia.reader.setting-sections.tce"]
base_revision: ca37e6a8bc9baf17bffa4cb756a03e5f1c51fa08
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.reader.setting-sections

設定詳細の公開項目は順序通りの自動目次と初期全開の独立アコーディオンで表示する。同名でも安定IDで区別し、閉じた項目へ目次から移動するときは展開して移動する。非公開項目名と件数は出さない。

根拠: 100 ST-02、320 R12、400 AC-67、420 A-RD15。以下は実在する保存済みシリーズについて、正常取得と認証条件を満たす閲覧断面（ヘッダーでは匿名読者と作者の各文脈）を対象とする。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.setting-sections.pi |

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
| 文脈表示 | eternalia.reader.setting-sections.pi/open |
