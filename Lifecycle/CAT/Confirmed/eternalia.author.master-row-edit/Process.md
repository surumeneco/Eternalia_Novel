---
cat_version: '0.3'
kind: process
id: eternalia.author.master-row-edit
status: confirmed
process: eternalia.author.master-row-edit
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.master-row-edit.pi", "eternalia.author.master-row-edit.tce"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---

# Process: master 行別編集保存

230の行別baseline/working/dirty/revision/status、320のR-06/R-07及び420のA-MT01,A-MT02に従う。既に取得したマスタの異なる行A/Bのうち、行Bに未保存の名称・値・順序等があるとき、行Aを保存して成功し一覧を再取得しても、行Bの入力と元改訂を維持する。行Aは実際に保存され、行Bの保存済み状態は変更しない。追加・削除・再取得、同時編集/競合は独立回帰として検証する。タグと区分の両方を対象とする。
本断面は別行保存後の観測。UI上の入力値、対象行のDB読戻し、対象外行の保存状態を独立に観測する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.master-row-edit.pi |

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
| 別行保存 | eternalia.author.master-row-edit.pi/save-other |
