---
cat_version: '0.3'
kind: process
id: eternalia.ui.publication-management-context
status: confirmed
process: eternalia.ui.publication-management-context
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.publication-management-context.pi", "eternalia.ui.publication-management-context.tce"]
base_revision: e0eacd301802f3d4a94b1abe499bf43426b468da
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.ui.publication-management-context

正規のシリーズ別公開管理では、URLのシリーズを唯一の対象とし、他シリーズのクエリや対象指定で切り替えない。シリーズ再選択とシリーズ自身の公開行は置かず、四領域の配下資料だけを表示・操作する。親経路はシリーズ名と対象自身の名を重複表示しない。パンくずと戻り先は正規の管理階層に対応する。既存の個別・一括公開と行別入力保持は維持する。

根拠: 200 §6、230 §3、320 A16・§4.3、420 A-IA04/06・A-PB01/02/03。以下は実在する保存済みシリーズについて、正常取得と認証条件を満たす閲覧断面（ヘッダーでは匿名読者と作者の各文脈）を対象とする。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.publication-management-context.pi |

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
| 文脈表示 | eternalia.ui.publication-management-context.pi/open |
