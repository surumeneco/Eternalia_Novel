---
kind: process
id: eternalia.author.editor-field-validation
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-field-validation
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: fa047b8ac426441841648e16b938a342232656bf
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.editor-field-validation.pi", "eternalia.author.editor-field-validation.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 個別編集の項目別入力エラー

320 §5/5.1、A-ED07。既存タイトル（最大150 UTF-16単位、空白のみ不可）、年代区分の相対年・出来事の区分内年（安全な整数、空・0・負を許す）、公開開始日時（既存JST入力契約、空による解除を維持）の検証において、拒否時は対象欄にフォーカスし、ラベルと一致した修正案内、aria-invalidと説明の対応を表示する。不正値による操作は送信せず、入力を保持する。訂正で当該エラーを解除する。章の自動保存でも無効タイトルを送信せず、入力を保持する（フォーカス移動なし）。保存・公開の意味、API/DB検証、既存通信/競合エラーの区別を維持する。対象は既存のタイトル/年数/公開開始日時のクライアントで識別可能な検証。APIの構造化エラー全般・各構造化入力の契約・ラベルの全面改訂は別範囲。観測は実Vue/Chromiumの固定認可済み作成・編集fixtureで、通信は模擬する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.editor-field-validation.pi |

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
| 検証 | eternalia.author.editor-field-validation.pi/validate |
