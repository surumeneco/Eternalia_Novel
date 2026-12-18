---
kind: process
id: eternalia.author.republication
cat_version: '0.3'
status: confirmed
process: eternalia.author.republication
source_refs:
  - https://drive.google.com/file/d/1YgJaY4gQQ5Stla9sdS5F05P-LMUTbZr_/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 2aba3bc070ace13752e3332c2b7f6b45a8536843
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.republication.pi", "eternalia.author.republication.tce"]
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 現在の保存版で再公開する

100 PB-18、PB-05、PB-10/12、215 §3、320 §4.3。全12公開単位の既存公開版あり・自身非公開から自身公開への明示的な変更では、同一トランザクションで現在の保存済み下書きの公開版を確定し、旧公開版を復活させない。既定の公開開始日時指定/未設定時の現在時刻を維持する。未来日時を指定した再公開は指定操作時の保存済み版を固定し、期限前は不可視、等号で公開、後の下書き保存だけで変わらない。自身公開中の日時変更のみ、および非公開化は公開版内容と公開版更新日時を変えない。祖先遮断・独立した子孫設定・子孫公開版、別対象を維持。下書き保存日時は変更しない。期待改訂競合、無効日時、公開版なしでの既存visibility経路による公開要求は既存通り拒否し変更なし。移動した設定は再公開時に保存済み所属へ反映する。単語の公開版だけの生成が自身非公開指定を解除しない既存契約は維持。UI操作語・初回非公開単語の公開導線・一括日時UIは別Work。以下は実際の共通ドメイン処理の固定シナリオ観測（12種、予約・移動・拒否）であり一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.republication.pi |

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
| 再公開 | eternalia.author.republication.pi/reopen |
