---
cat_version: '0.3'
kind: process
id: eternalia.ui.navigation-context
status: confirmed
process: eternalia.ui.navigation-context
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.navigation-context.pi", "eternalia.ui.navigation-context.tce"]
base_revision: e0eacd301802f3d4a94b1abe499bf43426b468da
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.ui.navigation-context

匿名読者にPC・携帯の両方でログイン導線を提供し、作者向け管理導線は認証時のみ。シリーズを選択していない場合は四領域を表示しない。作者が正規の管理シリーズ内を閲覧するとき、そのURLが指定する同じシリーズの管理ホームと四領域の正規管理リンクを提示する。別シリーズを示すクエリによってこの経路を変えない。公開シリーズ内では公開経路を提示する。

根拠: 200 §6、230 §3、320 §2、420 A-IA01/09・U08。以下は実在する保存済みシリーズについて、正常取得と認証条件を満たす閲覧断面（ヘッダーでは匿名読者と作者の各文脈）を対象とする。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.navigation-context.pi |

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
| 文脈表示 | eternalia.ui.navigation-context.pi/open |
