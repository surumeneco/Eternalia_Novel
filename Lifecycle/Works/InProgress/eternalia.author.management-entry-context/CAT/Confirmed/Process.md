---
kind: process
id: eternalia.author.management-entry-context
cat_version: '0.3'
status: confirmed
process: eternalia.author.management-entry-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: da81744c9545f9099158078f9deb091734a329b1
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.management-entry-context.pi","eternalia.author.management-entry-context.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 管理領域入口とマスタ・メモの現在地

320 §2.4/A04/A08/A17/A18/A19、230 §3、420 A-IA02/U09/U20の採用済み階層を、ストーリー・設定集管理入口、マスタ入口・区分・現行移行用タグ入口・シリーズ別タグ・メモの7画面に適用する。現在地を非リンク、祖先を正規リンクとして表示する。シリーズ別画面は認証済みの対象シリーズの名称を表示し、別シリーズqueryに従わない。取得中・失敗・未認証では未確認の名称を表示しない。領域入口の取得失敗時は再試行可能とし、確定所属の操作リンクを復旧する。狭幅のパンくずは折返す。既存のマスタ/メモ編集、認証、未保存保護・モーダル、シリーズ別APIを維持。旧未所属タグ・メモのデータ移行や旧経路の採否は別Work。PIは有限の実ブラウザ断面を分類し、実Interface・Capabilityの全閉集合を主張しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.management-entry-context.pi |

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
| 管理入口閲覧 | eternalia.author.management-entry-context.pi/open |
