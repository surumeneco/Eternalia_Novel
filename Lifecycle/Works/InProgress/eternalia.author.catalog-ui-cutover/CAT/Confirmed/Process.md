---
kind: process
id: eternalia.author.catalog-ui-cutover
cat_version: '0.3'
status: confirmed
process: eternalia.author.catalog-ui-cutover
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: c5f32877cbcf16e07487ed1861fa7d7568243f9d
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.catalog-ui-cutover.pi","eternalia.author.catalog-ui-cutover.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: シリーズ所属メモ・タグ管理への完全切替

CM-02/12/13、U23/U27、A-MT08、A-IA07。2026-12-09利用者確定：旧実運用データは存在せず、旧経路互換は不要。旧 /studio/memos と /admin/masters/tags を廃止。管理ホームからシリーズ管理へ、マスタメンテからシリーズを選んで正規タグ管理へ到達する。区分管理は全体共通を維持する。メモ、タグの取得・編集は同一シリーズのAPIのみを使用し、未所属の経路を提供しない。既存のTagPicker、保存と改訂、匿名拒否を維持する。以下は隔離DBと実Chromiumの有限観測であって、全画面・全入力の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.catalog-ui-cutover.pi |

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
| 管理経路確認 | eternalia.author.catalog-ui-cutover.pi/inspect |
