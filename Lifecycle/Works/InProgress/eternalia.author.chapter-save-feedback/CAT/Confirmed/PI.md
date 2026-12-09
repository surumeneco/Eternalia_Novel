---
kind: pi
id: eternalia.author.chapter-save-feedback.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.chapter-save-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 79d4bb7ff2db8c06eff8542c2a084fa0953727dc
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 保存通知と実保存の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{手動自動保存} | 必須 |
| 出力.手動保存単一通知 | 送信 | 真偽 | 必須 |
| 出力.自動保存単一通知 | 送信 | 真偽 | 必須 |
| 出力.自動保存時刻 | 送信 | 真偽 | 必須 |
| 出力.公開説明一箇所 | 送信 | 真偽 | 必須 |
| 出力.公開版不変 | 送信 | 真偽 | 必須 |
| 出力.通信断保持復旧 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 保存通知観測 |

## 制約
| 式 |
| --- |

日本語320px/英語1280pxの章編集で実保存、実自動保存、再取得確認時刻、公開設定近傍の説明、通信断と再試行、公開済み本文不変を観測する。既存回帰の改訂競合・リカバリは維持する。
