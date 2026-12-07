---
kind: process
id: eternalia.author.order-editor-feedback
cat_version: '0.3'
status: confirmed
process: eternalia.author.order-editor-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: cae2d45e4c409a2daae9378ce8ec7dbc4078bdb9
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.order-editor-feedback.pi", "eternalia.author.order-editor-feedback.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 管理編集の技術語と並べ替え結果の分離

320 §2.3/E16/§5、A-CW01/02。通常の編集画面では内部改訂番号を表示しない。作者認証が利用できない場合は作者操作を利用できないことを伝え、利用者へOAuth2/DBの設定を要求しない。所属確定済みの並べ替えは、通信切断・5xx等の結果未確認を拒否・競合と分離する。結果未確認には最新状態の確認を案内し、成功も失敗も断定せず、自動再送しない。明示的な再取得前は編集順を保持し、拒否・競合時も無断上書きせず編集順を保持。日本語・英語双方で意図を保持。既存の全兄弟、取消、改訂条件、公開順、他の親・本文・公開内容不変、作者認証を維持する。実DB・実ブラウザの有限断面であり一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.order-editor-feedback.pi |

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
| 管理編集結果確認 | eternalia.author.order-editor-feedback.pi/inspect |
