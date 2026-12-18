---
cat_version: '0.3'
kind: process
id: eternalia.author.series-catalog
status: confirmed
process: eternalia.author.series-catalog
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: ["eternalia.author.series-catalog.pi", "eternalia.author.series-catalog.tce"]
base_revision: 254b5848b00bce95e6b166fb2e5c5cd3ff5f18d1
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: シリーズ限定の作者資料マスタとメモ

CM-02/12/13、300/310、U22/G12、A-ED09。シリーズ別管理の作者限定APIを対象とする。実在する未削除シリーズの固定IDでメモとタグを作成・一覧・更新・削除する。同一シリーズのタグのみメモ及び設定へ指定でき、別シリーズのタグは同名でも独立したIDとして扱う。シリーズ内の同一グループ同名タグ重複は既存競合契約を維持する。越境IDは取得・更新・削除できない。メモは改訂一致で直接論理削除し、一覧から除外、本文と監査情報は保持、削除済みのメモは以後タグ操作を阻害しない。未削除メモがあるシリーズの削除は非連鎖の既存方針に従い拒否する。メモは公開コンテンツに含めない。旧グローバルレコードを根拠なく所属へ移動・消去せず保持する。今回のWorkはシリーズ限定経路を追加する段階であり、既存グローバル経路の廃止・既存データ割当・タグ選択画面・共通参照パネルへの接続は後続Work（本Work単独で最終要件消込しない）。PIの固定ケースは実PostgreSQL上のサービス観測であり、一般の型・全入力・実HTTP・外部作用の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.series-catalog.pi |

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
| 管理操作 | eternalia.author.series-catalog.pi/manage |
