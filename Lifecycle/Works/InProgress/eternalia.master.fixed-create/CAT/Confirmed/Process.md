---
kind: process
id: eternalia.master.fixed-create
cat_version: '0.3'
status: confirmed
process: eternalia.master.fixed-create
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 1368670c4e29ed4fbfe6180409e2e4e493482914
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.master.fixed-create.pi", "eternalia.master.fixed-create.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: マスタ管理の固定追加欄

320 A19/§4.4、220 §1.1/U02、A-MT05。区分管理とシリーズ別タグ管理で、既存件数や追加によって移動しない位置に新規追加の入力欄と操作を設ける。複数項目を入力してから送信する操作であるため、一つの新規入力欄を維持する。表の先頭配置はこの要求を満たす実装判断。追加対象のマスタ種別・シリーズ・既存検証・行の順序・他行の未保存入力・保存境界は変えない。以下は認証済み作者が使い捨てDBの両画面で既存行を編集し、新規行を一件追加する検証断面。全データ状態の一般証明を主張しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.master.fixed-create.pi |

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
| マスタ追加確認 | eternalia.master.fixed-create.pi/inspect |
