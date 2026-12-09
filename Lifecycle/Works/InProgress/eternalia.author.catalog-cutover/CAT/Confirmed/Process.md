---
cat_version: '0.3'
kind: process
id: eternalia.author.catalog-cutover
status: confirmed
process: eternalia.author.catalog-cutover
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: ["eternalia.author.catalog-cutover.pi","eternalia.author.catalog-cutover.tce"]
base_revision: 6a6ae67b56ae088a35de88f6a4271ef959a7f06a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# Process: 初回リリースのシリーズ所属境界

CM-02/12/13、300、310。12/09利用者明示により既存実運用データ移行・未所属互換は不要。作者メモとタグのシリーズ所属はDBで必須とし、未所属のサービス操作を拒否する。旧グローバルメモ・タグAPIを廃止する。シリーズ別APIの既存認可・同一シリーズ参照・越境拒否・論理削除・一意性を維持し、全体の区分マスタは維持する。本Workは実DBおよび実NestJS APIの有限観測を対象とする。画面導線と旧fixtureの整理は同じcutoverの後続段階で実施し、全て揃うまで統合しない。一般的な実装適合を有限観測のみで証明しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.catalog-cutover.pi |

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
| 所属契約確認 | eternalia.author.catalog-cutover.pi/inspect |
