---
cat_version: '0.3'
kind: process
id: eternalia.reader.timeline-comparison
status: draft
process: eternalia.reader.timeline-comparison
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/ad7b5a355a7582bfdd490182114ff23cce581606/Lifecycle/Works/InProgress/eternalia.public.timeline-comparison-empty/CAT/Confirmed/Process.md
refs: ["eternalia.reader.timeline-comparison.pi", "eternalia.reader.timeline-comparison.tce"]
base_revision: ad7b5a355a7582bfdd490182114ff23cce581606
semantic_contract: markdown-v2
language: ja
---
# Process: 読者の年代区分横並び比較

TL-03/04（12/02利用者再確認）・TL-05/06、U25、320 §4.2.2。取得済みのシリーズ実効公開投影から所属年代区分のみを選択候補とし、初期は全区分。任意の部分集合（単一と0件を含む）を選び、共通年C=R+Eが一致する出来事を同じ行の所属区分列に置く。選択した区分の換算可能な出来事が存在する年だけを昇順に並べ、同年・同区分の出来事は欠落・重複なく既存順を維持する。列は区分の既存順。区分内年はC−R、0・負数を年として表示し、空セルにも年を表示する。未知の相対年は未換算とし、同じ選択範囲の未換算出来事を別欄に置く。取得失敗・公開区分なし・選択なし・選択内出来事なしを区別する。列・出来事の名称リンクは正規公開詳細への導線。比較可能な出来事がない場合は、後発の空比較契約に合わせ、データ行のない比較表と比較行の説明を表示せず、選択公開区分の正規詳細リンクを別の一覧として維持する。公開出来事なしと全件換算不能を区別し、換算不能イベントの局所年・名称・概要・詳細リンクを維持する。詳細な表の見た目は設計裁量（320 A案に基づく実装候補）であり、利用者による具体UIの受入は別。公開投影以外を混ぜず、選択は表示操作のみで保存を行わない。本PIは実Vue画面の試験環境における7条件とDOM観測の射影。任意の年・列数への一般的な形式証明ではなく、実ブラウザと既存公開API/DB回帰で範囲を補完する。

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
