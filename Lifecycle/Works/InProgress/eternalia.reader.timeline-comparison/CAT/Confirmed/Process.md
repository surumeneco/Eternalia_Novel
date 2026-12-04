---
cat_version: '0.3'
kind: process
id: eternalia.reader.timeline-comparison
status: confirmed
process: eternalia.reader.timeline-comparison
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.reader.timeline-comparison.pi", "eternalia.reader.timeline-comparison.tce"]
base_revision: f895704332a4514d29a6a6ae50fa13a415f79f0a
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 読者の年代区分横並び比較

TL-03/04（12/02利用者再確認）・TL-05/06、U25、320 §4.2.2。取得済みのシリーズ実効公開投影から所属年代区分のみを選択候補とし、初期は全区分。任意の部分集合（単一と0件を含む）を選び、共通年C=R+Eが一致する出来事を同じ行の所属区分列に置く。選択した区分の換算可能な出来事が存在する年だけを昇順に並べ、同年・同区分の出来事は欠落・重複なく既存順を維持する。列は区分の既存順。区分内年はC−R、0・負数を年として表示し、空セルにも年を表示する。未知の相対年は未換算とし、同じ選択範囲の未換算出来事を別欄に置く。取得失敗・公開区分なし・選択なし・選択内出来事なしを区別する。列・出来事の名称リンクは正規公開詳細への導線。詳細な表の見た目は設計裁量（320 A案に基づく実装候補）であり、利用者による具体UIの受入は別。公開投影以外を混ぜず、選択は表示操作のみで保存を行わない。本PIは実Vue画面の試験環境における7条件とDOM観測の射影。任意の年・列数への一般的な形式証明ではなく、実ブラウザと既存公開API/DB回帰で範囲を補完する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.timeline-comparison.pi |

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
| 年表比較 | eternalia.reader.timeline-comparison.pi/compare |
