---
cat_version: '0.3'
kind: process
id: eternalia.author.master-delete-target
status: confirmed
process: eternalia.author.master-delete-target
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.master-delete-target.pi", "eternalia.author.master-delete-target.tce"]
base_revision: ea09ce2cea2814c4c5b048d0652d2d57c3741bf2
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---

# Process: eternalia.author.master-delete-target

区分マスタ削除の確認では削除対象の保存済み名称・種別を識別し、タグ利用中の説明を混入させない。編集中の名称と保存済み名称が異なるときに削除されるのは保存済みIDの行であり、未保存変更は削除を確認した場合だけ失われる。取消は元入力と永続状態を維持する。タグ削除時の参照保護は維持する。

根拠: 320 A19/E15/§4.4/§5、420 A-MT04,A-DS13。このWorkの正規ベクトルは実在する保存済み区分を用いた取消断面であり、確認後実行・新規行・タグの動作は実回帰でも検証する。シリーズ別タグ移行は別Work。

確認文は保存中の対象名と種別を示す。入力名を変更した場合と、保存名のままの場合の双方で、取消後に編集値と保存済みレコードを維持する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.master-delete-target.pi |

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
| 区分削除取消 | eternalia.author.master-delete-target.pi/cancel |
