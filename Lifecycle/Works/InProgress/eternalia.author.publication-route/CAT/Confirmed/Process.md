---
kind: process
id: eternalia.author.publication-route
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 14dbaefaab1280d4cd721856bba689b726ee0de1
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.publication-route.pi", "eternalia.author.publication-route.tce"]
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# Process: シリーズ固定の公開管理経路

230の旧経路除去方針、U09/U17/U20、320 A16/§4.3、A-IA04/06・A-PB08、400 R-07/R-11。公開管理の入口はシリーズ管理内の正規ルートのみ。シリーズの再選択とシリーズ自身の行を持たず、当該シリーズ所属の4領域の資料だけを操作対象とする。シリーズ自身の公開設定は個別編集で行う。旧URL互換不要の決定に従い、旧公開管理経路は除去し、旧画面へ戻るリンクもなくす。廃止経路は存在しないページとして扱う。正規経路の戻り先・編集先、対象指定の同一シリーズ制約、匿名作者データ遮断、未登録シリーズの操作対象なしを維持する。公開操作とAPI/DBは変更しない。観測は使い捨てDBの既知2シリーズ・匿名/作者・未登録シリーズの固定断面。全URL・全データ・実Discordの証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.publication-route.pi |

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
| 経路確認 | eternalia.author.publication-route.pi/inspect |
