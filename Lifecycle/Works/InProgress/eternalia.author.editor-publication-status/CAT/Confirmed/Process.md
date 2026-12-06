---
kind: process
id: eternalia.author.editor-publication-status
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-publication-status
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 07bfa7835c8464e91ae07c99cf89e9e23a476939
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.editor-publication-status.pi", "eternalia.author.editor-publication-status.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 個別編集の実効公開状態

PB-05/10/12、320 §4.3、230、A-PB07。個別編集では公開管理と同じ公開版の有無・自身設定・日時・公開版の祖先による実効状態を表示する。自身非公開と祖先非公開を区別し、保存済み公開開始日時とサーバー権威時刻から期限を再評価する。取得できない権威時刻は未取得とし、端末時計から閲覧可否を推測しない。閲覧状態の表示・再評価では編集・公開版・改訂・日時を変更しない。既存の公開操作/日時編集・下書き保護は保持する。隔離DBと実HTTP/Chromiumでの固定断面の観測であり、全入力の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.editor-publication-status.pi |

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
| 個別公開状態 | eternalia.author.editor-publication-status.pi/inspect |
