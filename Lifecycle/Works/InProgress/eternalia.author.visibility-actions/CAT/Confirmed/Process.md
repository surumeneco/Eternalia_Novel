---
kind: process
id: eternalia.author.visibility-actions
cat_version: '0.3'
status: confirmed
process: eternalia.author.visibility-actions
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 327975517ef902c2f4059e2d44e6aafe4b306d6b
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.visibility-actions.pi", "eternalia.author.visibility-actions.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 公開設定変更の操作・確認・結果

320 §4.3/5、U26、PB-05/06/10/11/12/16/18、A-PB07、R-07。公開設定変更は個別編集・公開管理行・一括で同じ作用を説明する。非公開化は現在の公開版と開始日時を保持し、配下の実効公開を遮断する。非公開の公開版を再公開すると保存済み下書きを反映し、予約日時を保持し、未設定なら現在時刻を使用する。公開設定を維持する場合に公開版更新とは表示しない。公開版なしを公開設定変更だけで公開できない。確認に対象・所属・日時への作用を示し、取消で選択・入力・永続状態を変えない。成功/失敗/結果未確認と操作を区別する。snapshot・API・DB契約は変えない。対象は個別編集の設定、公開管理行と混在一括の実HTTP/DB/Chromium断面。全12種や任意件数をこの断面だけで証明しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.visibility-actions.pi |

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
| 公開設定操作 | eternalia.author.visibility-actions.pi/inspect |
