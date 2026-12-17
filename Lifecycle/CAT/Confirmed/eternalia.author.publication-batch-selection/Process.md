---
cat_version: '0.3'
kind: process
id: eternalia.author.publication-batch-selection
status: confirmed
process: eternalia.author.publication-batch-selection
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.publication-batch-selection.pi", "eternalia.author.publication-batch-selection.tce"]
base_revision: ca37e6a8bc9baf17bffa4cb756a03e5f1c51fa08
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.author.publication-batch-selection

公開管理の一括処理は選択と実行対象を一致させる。フィルタ変更による非表示選択は明示し黙って実行対象から外さない。確認には対象名・必要所属・件数・操作・日時への影響を示し対象集合を固定する。取消は選択を維持して無変更。各行の成功・失敗・不明を区別し成功確認済の行だけ選択解除する。既存日時入力保持を維持。

根拠: 230 §3・5・6、320 §4.3、420 A-PB09、AC-94。以下は実在する保存済みシリーズについて、正常取得と認証条件を満たす閲覧断面（ヘッダーでは匿名読者と作者の各文脈）を対象とする。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

非表示の選択を明示して処理を止め、非表示分を解除した後に可視の二件を確認する。取消で選択を変えず、一方のみが競合したときは当該行だけを再操作の対象に残す。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.publication-batch-selection.pi |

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
| 公開対象の操作 | eternalia.author.publication-batch-selection.pi/batch |
