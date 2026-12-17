---
cat_version: '0.3'
kind: process
id: eternalia.author.publication-row-edit
status: confirmed
process: eternalia.author.publication-row-edit
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.publication-row-edit.pi", "eternalia.author.publication-row-edit.tce"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---

# Process: publication 行別編集保存

230の行別baseline/working/dirty/revision/status、320のR-06/R-07及び420のA-PB05に従う。公開管理にて公開版のある異なる行A/Bのうち、Bの日時を編集したままAの公開開始日時を保存して一覧を再取得してもBの入力・基準改訂を保持する。Aは実際に保存され、Bの公開設定および保持公開稿は不変。別行公開/非公開・再読込/競合・部分失敗は回帰として検証する。
本断面は別行保存後の観測。UI上の入力値、対象行のDB読戻し、対象外行の保存状態を独立に観測する。

異なる二行の日時を編集し、一方だけを保存する。保存された行と、未保存の入力が残る行を区別し、保存対象を入れ替えても他行の改訂・公開日時を維持する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.publication-row-edit.pi |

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
| 行別日時保存 | eternalia.author.publication-row-edit.pi/save |
