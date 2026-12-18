---
cat_version: '0.3'
kind: process
id: eternalia.reader.timeline-detail
status: confirmed
process: eternalia.reader.timeline-detail
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.reader.timeline-detail.pi", "eternalia.reader.timeline-detail.tce"]
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# Process: 年表の公開詳細

TL-01〜06、320 R20/R21。区分詳細は区分名・本文、0年が対応する永続基準年代区分の名称・年と、その区分の公開出来事を局所年昇順（同年は既存順）、各局所年・基準年代区分名と換算年・正規詳細リンクとともに表示する。出来事詳細は名称・本文、所属する公開区分へのリンク、局所年と永続基準年代区分名・換算年 E+R−R基準 を表示する。出来事年欠損・換算不能を0と混同しない。公開区分の相対年欠損は正常状態ではない。基準の非公開情報を露出させず、整合しない公開投影は取得失敗として扱う（eternalia.timeline.reference-integrity の異常契約。誤経路・非公開404と区別）。比較画面で一時選択した表示基準を永続化しない。全区分年表へ戻れる。既存の正規経路・公開投影・取得失敗境界を維持し、内部キーは利用者向けラベルに置換する。具体的な表示部品は設計裁量。PIは固定公開データの実画面観測を射影した7条件であり任意入力全体の証明ではない。

対象の区分内年と基準年は区別して扱う。区分詳細には基準年と出来事へのリンク、出来事詳細には所属区分へのリンクを示す。年がないときは未設定を示し、誤った経路で本文を開かない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.timeline-detail.pi |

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
| 詳細表示 | eternalia.reader.timeline-detail.pi/show |
