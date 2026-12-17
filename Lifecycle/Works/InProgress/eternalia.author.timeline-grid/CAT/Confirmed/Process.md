---
cat_version: '0.3'
kind: process
id: eternalia.author.timeline-grid
status: confirmed
process: eternalia.author.timeline-grid
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.timeline-grid.pi", "eternalia.author.timeline-grid.tce"]
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# Process: 作者の年表管理グリッド

TL-01/02/03/05、320 A15。作者の選択シリーズ内の年代区分グリッドは名称・区分0年が対応する基準年代区分名と換算年・順序・公開状態を表示する。出来事グリッドは名称・所属区分（親固定の場合省略可能）・区分内年・基準年代区分名と換算年を表示する。基準年 E+R−R基準 は同一シリーズの下書き区分と下書き出来事から算出した読取り値で、公開版を混ぜず、未設定・換算不能と0を区別する。二種のグリッドは独立し既存の表示順・親フィルタ・追加先・編集導線・公開状態を維持する。読者公開版や保存操作を変更しない。本PIの3条件は固定の作者データに対する実Vue観測であり、任意入力への一般証明ではない。公開実効状態の横断契約、区分移動、基準年による編集・ソートは別Work。

年代区分と出来事を同じ系列の下書きで比較する。出来事では区分内年と基準年を並べ、負年・零年と未設定を区別する。上位の区分が決まるまでは出来事の追加先を決めない。所属・編集先と全行の換算値は行単位でも照合する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.timeline-grid.pi |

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
| 管理表示 | eternalia.author.timeline-grid.pi/show |
