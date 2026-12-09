---
cat_version: '0.3'
kind: process
id: eternalia.reader.timeline-detail
status: confirmed
process: eternalia.reader.timeline-detail
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.reader.timeline-detail.pi", "eternalia.reader.timeline-detail.tce"]
base_revision: 96b2e487942f2706e0d48ab0c34efa5623c76b63
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 年表の公開詳細

TL-01〜06、320 R20/R21。区分詳細は区分名・本文、0年が対応する共通年（未設定は換算不能）と、その区分の公開出来事を局所年昇順（同年は既存順）、各局所年・共通年・正規詳細リンクとともに表示する。出来事詳細は名称・本文、所属する公開区分へのリンク、局所年と算出可能な共通年 C=R+E を表示する。欠損・換算不能を0と混同しない。全区分年表へ戻れる。既存の正規経路・公開投影・取得失敗境界を維持し、内部キーは利用者向けラベルに置換する。具体的な表示部品は設計裁量。PIは固定公開データの実画面観測を射影した6条件であり任意入力全体の証明ではない。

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
