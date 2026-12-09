---
kind: process
id: eternalia.public.reader-route
cat_version: '0.3'
status: confirmed
process: eternalia.public.reader-route
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: bc734a648719e54a034798e3f94b90a34eb8b2f9
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.reader-route.pi", "eternalia.public.reader-route.tce"]
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# Process: 読者の正規閲覧経路への一本化

U20・230 §3・320 R01〜R23・A-IA08/A-RD06/R23。シリーズから4領域・全所属階層へ辿り、公開版だけを匿名閲覧可能にする。旧トップレベル4領域と各旧系列別ルート、旧 /read と /items の並列経路は廃止（旧URL互換不要）。正規ページの既存公開・所属制約、公開API、章ページ送り・前後章・資料表示は維持する。旧一覧の作者用新規シリーズ/編/カテゴリ/言語/年代区分作成導線は正規一覧へ移す。匿名には作者操作を表示しない。安定IDジャンプは公開祖先に基づく正規経路のみに解決し、非公開・不存在は同じ安全な404、取得失敗は非公開と区別し再試行可能とする。閲覧・失敗・ジャンプでは保存状態を変更しない。観測は使い捨てDBの固定断面であり全入力の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.public.reader-route.pi |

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
| 経路確認 | eternalia.public.reader-route.pi/inspect |
