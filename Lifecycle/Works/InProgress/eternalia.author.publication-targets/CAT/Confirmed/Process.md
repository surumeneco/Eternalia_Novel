---
kind: process
id: eternalia.author.publication-targets
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-targets
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 9d0599a7c6a14e1de56c3873a40c15643f3e3466
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.publication-targets.pi", "eternalia.author.publication-targets.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 公開操作の対象所属と実作用の識別

320 §4.3/5、U09/U17/U26、PB-05/06/10/12/16/18、A-PB07/08、R-07。個別編集と公開管理行の非公開対象では、再公開と同じ作用の公開版更新を並べない。公開版が存在する非公開の非単語では公開操作を一つとし、保存済み下書きを再公開する。非公開単語では公開版反映（非公開のまま）と再公開は異なる。公開版がない場合は公開版作成を経る既存契約を維持する。公開設定・日時変更と公開版更新のAPI/DB契約、一括操作の意味は変更しない。操作の確認は対象名・種類・現在の保存済み下書きの必要な親経路・日時を明示する。正規シリーズ内でシリーズを反復せず、設定項目はカテゴリと設定、出来事は年代区分、章は編と部を識別する。取消は永続状態を変更しない。正規公開管理の戻り先・編集先をシリーズ管理階層に保つ。本Workの実ブラウザ断面は12種の既存公開版を非公開にした状態（管理行はシリーズ自身を除く11種）と未公開の設定・非公開単語である。全状態の実行証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.publication-targets.pi |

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
| 対象確認 | eternalia.author.publication-targets.pi/inspect |
