---
cat_version: '0.3'
kind: process
id: eternalia.author.tip-tag-storage
status: confirmed
process: eternalia.author.tip-tag-storage
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tip-tag-storage.pi", "eternalia.author.tip-tag-storage.tce"]
base_revision: 945e18eebda6966b2eafd229834298183f8a3532
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 設定下書きのタグID列

CM-12、ST-04、AC-48。設定の作成・更新時、正しい同一シリーズのタグID列を、タグの選択件数に固有の上限を課さず選択順に保持する。重複や不正なIDは拒否する。一般の通信・構造化データの容量制限は維持する。

観測範囲は設定下書きの作成・更新に共通するID列の入力検査と保持。所属や存在の検査は保存先との照合を要し、ここでは正規の選択を前提とする。実際の登録・公開先と表示の照合はAC-48で別に行う。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.tip-tag-storage.pi |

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
| 設定作成 | eternalia.author.tip-tag-storage.pi/create |
| 設定更新 | eternalia.author.tip-tag-storage.pi/edit |
