---
cat_version: '0.3'
kind: pi
id: eternalia.ui.recent-status.pi
status: confirmed
process: eternalia.ui.recent-status
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: []
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# PI: eternalia.ui.recent-status.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.actor.user | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 出力.取得中表示 | 送信 | enum{読込,空,失敗,一覧,その他} | 必須 |
| 出力.失敗後表示 | 送信 | enum{読込,空,失敗,一覧,その他} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| reload-failure | 受付 | 再取得失敗 |

## 制約
| 式 |
| --- |

読込は読み込み中の情報、空は正常0件、失敗は取得失敗の情報、一覧は新着項目、その他はいずれもないか複数種を同時に表示している状態。表示種別は利用者から観測可能な情報のみで判定する。
