---
kind: process
id: eternalia.author.mutation-feedback
cat_version: '0.3'
status: confirmed
process: eternalia.author.mutation-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: cd8a34c0ec1a4d3a779f265b2cf945701f867442
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.mutation-feedback.pi", "eternalia.author.mutation-feedback.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: メモ保存と再取得の状態分離

320 §4.4/§5、A-CW02/04、CM-02/13。作者専用メモのPOST/PATCHがコミット済みのメモと改訂を応答した場合、保存対象を編集画面と一覧へ反映し、取得失敗と保存失敗を混同しない。保存済み応答を基準に次回の保存を行い、保存中の後続入力は破棄しない。一覧の明示的再取得が失敗した場合、既知の一覧・選択・入力を維持して前回取得時の表示であることを示し、再試行成功で取得失敗表示を解消する。HTTP 409の競合と通信/5xxによる更新結果未確認を分離し、入力は維持する。400/401/403/404等の既知の拒否は既存の安全なエラー翻訳を維持する。メモ、個別資料、マスタ、公開管理の既存操作エラーに同じ結果未確認の表示境界を適用する。公開管理の一括処理と更新後読戻しの既存不明結果・書込禁止契約は維持する。DB/API・公開内容・所属・タグ参照・検索条件は変更しない。以下は実DB・作者ブラウザと明示的なHTTP故障注入による有限断面であり、一般証明ではない。

320 §4.4/§5、A-CW04、CM-12、A17/E14の既存契約に基づき、シリーズ所属メモ一覧の補助タグ取得失敗はメモ本体の取得失敗や検索0件と区別する。選択中のメモの有無にかかわらずタグ取得失敗を明示し、同一シリーズのタグ候補のみを再取得できる。タグ取得が未確認の間はタグ名による検索結果を確定0件と表示しない。再試行成功で現在の検索語に合致するメモを表示し、編集中の名称・本文・タグID・改訂・選択を維持し、メモの再取得・保存・破棄を伴わない。既に取得したタグ候補は同一シリーズの再取得失敗時に維持する。旧未所属経路の廃止やデータ移行は別Workとする。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.mutation-feedback.pi |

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
| メモ保存状態確認 | eternalia.author.mutation-feedback.pi/inspect |
