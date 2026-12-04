---
cat_version: '0.3'
kind: process
id: eternalia.author.master-dirty-leave
status: confirmed
process: eternalia.author.master-dirty-leave
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.master-dirty-leave.pi", "eternalia.author.master-dirty-leave.tce"]
base_revision: ea09ce2cea2814c4c5b048d0652d2d57c3741bf2
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---

# Process: eternalia.author.master-dirty-leave

未保存のマスタ行を編集中にアプリ内の別ページへ移動し、破棄確認で編集継続を選んだ場合、移動せず元の未保存入力を保持する。マスタの別行保存・再取得で保持する既存契約を維持する。確認で破棄を選んだ場合に限り移動する。ブラウザ終了時は通常のbeforeunloadの制約に従う。

根拠: 320 A19/E15/§4.4/§5、420 A-MT03。このWorkの正規ベクトルは実在する保存済み区分を用いた取消断面であり、確認後実行・新規行・タグの動作は実回帰でも検証する。シリーズ別タグ移行は別Work。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.master-dirty-leave.pi |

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
| 未保存離脱取消 | eternalia.author.master-dirty-leave.pi/cancel |
