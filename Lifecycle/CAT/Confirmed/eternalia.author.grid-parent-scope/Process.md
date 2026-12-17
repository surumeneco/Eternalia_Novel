---
cat_version: '0.3'
kind: process
id: eternalia.author.grid-parent-scope
status: confirmed
process: eternalia.author.grid-parent-scope
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.grid-parent-scope.pi", "eternalia.author.grid-parent-scope.tce"]
base_revision: ca37e6a8bc9baf17bffa4cb756a03e5f1c51fa08
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.author.grid-parent-scope

管理一覧で階層のある資料は当該シリーズ内の必要な親による絞込を提供し、章は編と部に対応する。新規追加は固定済または明示選択済の親だけに対応する一つの導線とし、複数候補の未選択時は親選択を促す。親固定の場合は不要な親列を省く。別シリーズを混入させない。

根拠: 200 §6、230 §3、320 A05–A15・§5、420 A-GR01/03/04。以下は実在する保存済みシリーズについて、正常取得と認証条件を満たす閲覧断面（ヘッダーでは匿名読者と作者の各文脈）を対象とする。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

親候補が複数の初期状態では追加先を決めない。上位の編で絞った結果、唯一の部が残ればその部が追加先になる。部・言語を明示したときも表示行と追加先の所属を一致させる。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.grid-parent-scope.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 親を指定 | eternalia.author.grid-parent-scope.pi/filter |
